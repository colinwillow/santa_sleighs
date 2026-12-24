// ---------------------------------------------------------------- player
const player = {
  pos: new THREE.Vector3(...SLICE.spawn), vel: new THREE.Vector3(), yaw: 0, grounded: true, air: 0, jumps: 0,
  rollT: 0, dashes: 0, slideT: 0, slideDir: new THREE.Vector3(), frollT: 0, hitT: 0, hitN: 0, stillT: 0, kd: null, swapT: 9, swapTo: 0, combatT: 0, combatYaw: 0, throwT: 9, cockT: 0, nadePend: null, pushT: 0, jumpBuf: 0, jumpSide: null, jumpAt: 0, restUp: 1, swingT: 9, swingN: 0, swingHit: true, swingDir: new THREE.Vector3(), rollDir: new THREE.Vector3(), fireCd: 0, recoil: 0, blastT: 0, flipT: 9, jumpT: 9, landT: 9,
};
const HALF = .32, HEIGHT = 1.7, STEP = .55;
// back to the snappy jump (his, build 16: "I don't like the floats unless you have the jet pack") -- only the jetpack floats
const RUN = 6.8, GRAV = 28, JUMPV = 11.6, FLIPV = 11.6, ROLLT = .5; // (build 171, his: "jump a little higher; the second jump the same height again, added on"): 1.86 m -> 2.4 m, the double jump adds the same
const DODGE = { v: 18, floor: .45 };
// GROUND / AIR FEEL, after Korajin's MOVE table: speed is ACCELERATED to (not lerped), with a short GATHER from a standing start; on
// the ground the part of the velocity that is not where the stick asks dies fast (GRIP: no ice-skating round corners); a stop is a
// hard DRAG; in the air the push is weaker and the body keeps its momentum. Falling is heavier than rising (snappy arcs, no float);
// a jump pressed just before landing is kept (BUFFER), and a jump just after running off an edge still counts (COYOTE).
const MV = { acc: 46, drag: 52, push0: .45, pushT: .18, grip: 18, airAcc: 16, airDrag: 1.2, fallK: 1.35, buffer: .13, coyote: .12, face: 18, faceRun: 13 };
const root = new THREE.Group(); GFROOT.add(root); // (build 226) under the gravity field's view node: the identity in FLAT

// solids overlapping an AABB: static boxes + voxel cells
function overlaps(minx, miny, minz, maxx, maxy, maxz, out) {
  if (GF.local) return gravOverlaps(minx, miny, minz, maxx, maxy, maxz, out, overlaps); // (build 226) her local frame: the box goes out to the world, the hits come back
  out.length = 0;
  for (const b of sgBox(minx, minz, maxx, maxz)) if (!(b.cz && GF.noBody && (b.czI === undefined || b.czI === GF.noBodyI || GF.noBodyI === 'all')) && /* (orbit) only the cube that owns her is her floor, not a box */ maxx > b.min.x && minx < b.max.x && maxy > b.min.y && miny < b.max.y && maxz > b.min.z && minz < b.max.z) out.push(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z);
  voxOverlaps(minx, miny, minz, maxx, maxy, maxz, out); /* (build 248) the voxel sandbox's grid (02b) */ bkOverlaps(minx, miny, minz, maxx, maxy, maxz, out); /* (05m) the bike track's banks / pipes / deck */ if (typeof arnOverlaps === 'function') arnOverlaps(minx, miny, minz, maxx, maxy, maxz, out); /* (05y) the arena's potholes: their sides */ if (CON.on) conOverlaps(minx, miny, minz, maxx, maxy, maxz, out); /* (05za) the Construct's round wall, for the wall run's probes */
  const i0 = Math.floor(minx / CELL), i1 = Math.floor((maxx - 1e-6) / CELL), j0 = Math.max(0, Math.floor(miny / CELL)), j1 = Math.floor((maxy - 1e-6) / CELL);
  const k0 = Math.floor(minz / CELL), k1 = Math.floor((maxz - 1e-6) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++)
    if (cells.has(key(i, j, k))) out.push(i * CELL, j * CELL, k * CELL, (i + 1) * CELL, (j + 1) * CELL, (k + 1) * CELL);
  for (const b of barrels) if (b.alive) {
    const x0 = b.pos.x - .4, x1 = b.pos.x + .4, z0 = b.pos.z - .4, z1 = b.pos.z + .4, y1 = b.pos.y + .55;
    if (maxx > x0 && minx < x1 && maxz > z0 && minz < z1 && miny < y1 && maxy > 0) out.push(x0, 0, z0, x1, y1, z1);
  }
  return out;
}
const OV = [];
const box = p => [p.x - HALF, p.y, p.z - HALF, p.x + HALF, p.y + HEIGHT, p.z + HALF];
function moveAxis(ax, d, P = player) { /* (BOTS, 12_bots) any body: the player by default, a bot's body too */
  const p = P.pos;
  p[ax] += d;
  const b = box(p); overlaps(...b, OV);
  if (!OV.length) return false;
  if (ax !== 'y') {
    // step up onto anything low enough
    let top = 0; for (let o = 0; o < OV.length; o += 6) top = Math.max(top, OV[o + 4]);
    /* (build 528, his: "she starts to do a flip and then RE-GRABS onto the tip of the edge of the wall"): no step-up while the LIP POP rises -- it set her
       grounded mid-flip (the pop + the flip ended, the face un-spent) and the next frame a fresh wall run caught her on the same face. She clears the
       top in the air and the pop carries her in over it (07b) */
    const popUp = P === player && P.wrVault && P.vel.y > -.5; if (popUp && top - p.y <= STEP && top - p.y > 0 && !P.wrVault.blk) { P.wrVault.blk = 1; lipStat(null, 're-grab blocked'); } /* counted once per pop */
    if (!popUp && top - p.y <= STEP && top - p.y > 0) {
      const y0 = p.y; p.y = top + 1e-3;
      overlaps(...box(p), OV);
      /* (build 453, his: "I'm just STANDING, nobody shooting me, and my character briefly and repeatedly FALLS about half a foot to a foot DOWN through the
         ground, then EASES UP"): this lift glide wrote to the PLAYER whichever body stepped -- every BOT (12_bots, which moves through this same moveAxis)
         climbing a block anywhere on the map dropped her model by its step (.5 m) and eased her back up. Now only her own step glides her, and a
         sub-5 cm settle snaps (no glide for a hair) */
      if (!OV.length) { if (P === player) { if (p.y - y0 > .05 && !(typeof STPG !== 'undefined' && STPG.on && P.wasGnd)) P.visDy = (P.visDy || 0) - (p.y - y0); if (P.air > .1 && p.y - y0 > .2) P.mantle = { ax, s: Math.sign(d), y: p.y, t: 0 }; } /* (build 410) caught in the air: the MANTLE pose (07b) */ /* (build 408) the step / lip lift: the body + camera glide up it (07b wrPose), no teleport */ P.grounded = true; return false; }
      p.y = y0; overlaps(...box(p), OV);
    }
    for (let o = 0; o < OV.length; o += 6) {
      const lo = ax === 'x' ? OV[o] : OV[o + 2], hi = ax === 'x' ? OV[o + 3] : OV[o + 5];
      if (d > 0) p[ax] = Math.min(p[ax], lo - HALF - 1e-4); else p[ax] = Math.max(p[ax], hi + HALF + 1e-4);
    }
    return true;
  }
  for (let o = 0; o < OV.length; o += 6) {
    if (d < 0) p.y = Math.max(p.y, OV[o + 4]); else p.y = Math.min(p.y, OV[o + 1] - HEIGHT - 1e-4);
  }
  return true;
}

// ---------------------------------------------------------------- the character
const MELCLIPS = ['katana_spin', 'katana_slash_1', 'katana_combo3', 'katana_360h', 'katana_slash_3', 'katana_down', 'katana_jump_attack', 'melee_01', 'melee_02', 'melee_03', 'melee_05', 'flying_kick', 'hurricane_kick', 'slide_kick'];
const CLIPS = [...MELCLIPS, 'idle', 'run_f', 'run_fl', 'run_l', 'run_bl', 'run_b', 'run_br', 'run_r', 'run_fr', 'jump', 'fall', 'flip', 'roll', 'land', 'chop', 'sweep', 'legs_f', 'legs_b', 'legs_l', 'legs_r', 'float', 'throw', 'calm', 'swap', 'up_back', 'up_belly',
  // his own Mixamo set (the cyber girl; other characters fall back where a clip is missing)
  'walk', 'jog', 'float_back', 'float_belly', 'slide', 'hitback', 'hithead1', 'hithead2', 'fallroll', 'idle2',
  // her PISTOL pack (upper body only): idle, run, run backward, strafe left / right
  'p_idle', 'p_run', 'p_runb', 'p_strl', 'p_strr',
  // Korajin's held poses for the code-driven air flips (from his heroine): the tuck, and the opening before a landing
  'tuck', 'flip_open', 'slam'];
// TWO LAYERS (his: "torso up and then legs down"): every clip is split into a LOWER action (hips + legs) and an UPPER one (spine and up).
// The rifle clips only ever drive the UPPER body -- their legs waddle -- and plain runs (legs_*) drive the legs. In the air the legs
// FLOAT (Mixamo "Floating"); the upper body floats too unless he is aiming / shooting, when it holds the RPG.
const LOWER = /(Hips|UpLeg|Leg|Foot|ToeBase)\.(position|quaternion|scale)$/;
// each of the 8 run sectors as a mix of the four plain leg runs
const LEGMIX = { run_f: { legs_f: 1 }, run_fl: { legs_f: .5, legs_l: .5 }, run_l: { legs_l: 1 }, run_bl: { legs_b: .5, legs_l: .5 },
  run_b: { legs_b: 1 }, run_br: { legs_b: .5, legs_r: .5 }, run_r: { legs_r: 1 }, run_fr: { legs_f: .5, legs_r: .5 } };
// the PISTOL's upper body for each run sector (her pack has no diagonals: they take the nearer straight run)
const PISMAP = { idle: 'p_idle', jump: 'p_idle', land: 'p_idle', run_f: 'p_run', run_fl: 'p_run', run_fr: 'p_run', run_l: 'p_strl', run_r: 'p_strr', run_b: 'p_runb', run_bl: 'p_runb', run_br: 'p_runb' };
const PRUNS = ['p_run', 'p_runb', 'p_strl', 'p_strr'];
const RUNS = ['run_f', 'run_fl', 'run_l', 'run_bl', 'run_b', 'run_br', 'run_r', 'run_fr']; // every 45 deg, counter-clockwise from forward (+X is his LEFT)
let mixer = null; const act = {}; const W = {};
let model = null, shoulderR = null, spine2 = null;
const B = {}; // arm bones for the RPG hold
const launcher = new THREE.Group();
const gunLight = new THREE.PointLight(0xdfe8ff, 0, 11, 1.6);
{
  const olive = new THREE.MeshStandardMaterial({ color: 0x4d5536, roughness: .7, metalness: .2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b2b28, roughness: .5, metalness: .5 });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, 1.05, 12), olive); tube.rotation.x = Math.PI / 2; tube.position.z = .05;
  const head = new THREE.Mesh(new THREE.ConeGeometry(.12, .34, 12), noseMat); head.rotation.x = Math.PI / 2; head.position.z = .78;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), rocketMat); bulb.scale.z = 1.4; bulb.position.z = .6;
  const grip = new THREE.Mesh(new THREE.BoxGeometry(.05, .16, .07), dark); grip.position.set(0, -.12, .15); grip.rotation.x = .3;
  const sight = new THREE.Mesh(new THREE.BoxGeometry(.04, .07, .12), dark); sight.position.set(-.08, .08, .25);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(.075, .1, .16, 12, 1, true), dark); bell.rotation.x = Math.PI / 2; bell.position.z = -.5;
  launcher.add(tube, head, bulb, grip, sight, bell);
  // a light on the gun (night): exists from boot at intensity 0 so nothing recompiles when it comes on (Korajin's torch rule)
  gunLight.position.set(0, .12, .7); scene.add(gunLight); // (build 80: NOT a child of the launcher -- showing / hiding the launcher changed the
  // scene's light count, which recompiles EVERY shader: his "big hitch every time I take out the rocket launcher". It stays in the scene and
  // follows the launcher's muzzle each frame)
  launcher.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
GFROOT.add(launcher); // (build 235) beside her body, under the gravity field's view node (the identity in FLAT)

// Root motion: the game moves the body, so the hips' horizontal travel (X / Z) comes out of every clip -- the Y always stays (the hop of a
// run, the bob of an idle, the dip of a roll / get-up). A clip that only DRIFTS (loops, idles, small hits) loses just its straight-line drift
// and keeps its sway; one that really travels (slide 6.9 m, fall roll 3.1 m, hit-back 1.7 m) is pinned to its first frame. allAxes pins Y too.
const ROOTM = { sway: .25 };
function stripRootXZ(clip, allAxes = false) {
  for (const t of clip.tracks) {
    if (!/Hips\.position$/.test(t.name)) continue;
    const v = t.values, n = v.length / 3;
    for (const ax of allAxes ? [0, 1, 2] : [0, 2]) {
      const a = v[ax], b = v[(n - 1) * 3 + ax];
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < n; i++) { const r = v[i * 3 + ax] - (a + (b - a) * i / Math.max(1, n - 1)); lo = Math.min(lo, r); hi = Math.max(hi, r); }
      const keep = !allAxes && hi - lo < ROOTM.sway;
      for (let i = 0; i < n; i++) v[i * 3 + ax] = keep ? v[i * 3 + ax] - (b - a) * i / Math.max(1, n - 1) : a;
    }
  }
  return clip;
}

// SEAMLESS LOOPS (his, build 54: the title idle "breathes, then glitches... a hitch at the end"): a Mixamo loop's last frame rarely equals
// its first, so the wrap popped. The last `w` seconds of every looping clip ease into its first frame (slerp / lerp, smoothstep).
const LOOPS = { idle: ['idle', 'calm', 'idle2', 'p_idle'], loop: ['float', 'float_back', 'float_belly', 'fall', 'walk', 'jog'] };
// (build 59: the first version eased the last frames back to the first POSE in w s -- position-continuous, but the forearm then swept
// ~10 cm in half a second at every wrap: still a hitch, measured 11 mm/frame on the title idle vs a .7 mm median.) Now a true LOOP
// CROSSFADE: the clip is shortened by w, and its first w seconds blend from the TAIL (time + D) into the head, so the motion runs straight
// through the wrap with its own velocity.
function seamBlend(clip, w) {
  const d = clip.duration; if (d < w * 3) w = d / 3; const D = d - w;
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  for (const t of clip.tracks) {
    const n = t.getValueSize(), I = t.createInterpolant(), T = [], V = [];
    const at = u => Array.from(I.evaluate(Math.min(u, d)));
    const times = [0, ...t.times.filter(x => x > 1e-4 && x < D - 1e-4), D]; // (build 60: the baked keys start at 1/24 s -- [0, 1/24) held the first key: the run 'repeated a frame')
    for (const u of times) {
      let v = at(u);
      if (u < w) { const s = u / w, k = s * s * (3 - 2 * s), tail = at(u + D);
        if (n === 4) { qa.fromArray(tail); qb.fromArray(v); if (qa.dot(qb) < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w); v = qa.slerp(qb, k).toArray(); }
        else v = tail.map((x, i) => x + (v[i] - x) * k); }
      T.push(u); V.push(...v);
    }
    t.times = new Float32Array(T); t.values = new Float32Array(V);
  }
  clip.duration = D; return clip;
}
// ---------------------------------------------------------------- the cast: every character carries the same 16 baked clips
// (Mixamo names), Draco + WebP compressed (tools/rig_*.sh). Each loads into its own record; useChar swaps the live one.
const CHARS_ALL = [ /* (1371) the FULL list: a hidden hero can still lend its clips (clipsFrom) -- hiding 'cyber' in 1369 broke every borrower */
  { id: 'jax', name: 'JAX', hidden: 1, file: './models/characters/jax.glb?v=' + BUILD }, /* (his, Dec 2: JAX + GILLIE out of the game for now -- kept in the repo; drop `hidden` to bring one back) */
  { id: 'gillie', name: 'GILLIE', hidden: 1, file: './models/characters/gillie.glb?v=' + BUILD },
  // (build 759) CYANIDE BASE: his newer CYANIDE with his OWN cloth rig (cyanide_base.glb: front + back chains, thigh colliders) -- the borrowed-clip path like CYANIDE
  /* (SANTA b108) NO-COAT SANTA (his pick, lane B b107; was TOUGH SANTA in b105) (models/characters/SANTA.md): his own 26 clips, so no clipsFrom / armOut; 1.75 m (headY 1.42 = v1's 2.0 m). First = the default pick */
  { id: 'santa', name: 'SANTA', extraClips: ['gat_idle', 'gat_fire', 'rescue_toss'], /* (lane B b142) his Gatling hip-carry, baked on his rig: played on the upper layer by 09k gatUpper */ hairChains: ['hat_01'], /* (lane B) his floppy hat: hat_01 > 02 > 03 > hat_tip on the hair chain sim */ voice: 'brute', file: './models/characters/santa_nocoat.glb?v=' + BUILD, poses: './models/characters/santa_poses.glb?v=' + BUILD, /* (lane B) CYANIDE's gun stances (pose_rifle / pose_pistol / pose_rpg) baked on his rig: they own the gun hold while a gun is up, as on her */ fistDiag: 27.9, /* (lane B) his fist's diagonal = CYANIDE's measured (07 fistFrames) */ headY: 1.24, heft: 1.6 },
  /* (SANTA b123) THE ELF GIRLS, lane D (models/characters/ELVES.md): own 59 clips, 1.575 m in the file (an own-clip hero plays at the file's size; headY informational) */
  { id: 'elf_red', extraClips: ['rescue_toss'], name: 'RED ELF', voice: 'cute', file: './models/characters/elf_red.glb?v=' + BUILD, poses: './models/characters/elf_red_poses.glb?v=' + BUILD, /* (lane D) Cyanide's gun stances, chest upright + rifle support hand */ headY: 1.24 },
  { id: 'elf_brown', extraClips: ['rescue_toss'], name: 'BROWN ELF', voice: 'cute', file: './models/characters/elf_brown.glb?v=' + BUILD, poses: './models/characters/elf_brown_poses.glb?v=' + BUILD, /* (lane D) Cyanide's gun stances, chest upright + rifle support hand */ headY: 1.30 },
  { id: 'cyanb', name: 'CYANIDE', lampMount: 'head', danceArm: [13, 14], /* (dance arms: armfit.mjs) */ /* (his: THE CYANIDE now -- first in the roster = the default hero; id kept: her glow keys, skins, saved picks) */ file: './models/characters/cyanide_base.glb?v=' + BUILD, clipsFrom: 'cyber', cloth: true, leanFix: 9, /* measured 6.8 deg forward on the title, as CYANIDE */ poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.517, titleLift: 30, voice: 'cyanide', ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (build 738) THE NEW MAIN CYANIDE (his models/characters/cyanide.glb, Mixamo-named, no clips): FIRST in the order (a fresh link opens on her). The borrowed-clip
  // path like ULTRA -- CYANIDE CLASSIC's clips + stance retargeted at load (her rest corrected), head 1.517 m, the title lift, weapon joints + the thigh holster
  // measured on her, the pistol on the code arm until her own clip, CYANIDE's voice, her spot glow keys. No lean fix: her torso leans back 5.4 deg (PEACHES 6.4).
  // Her waist RIBBONS (front + back, in the body mesh, weighted to the thighs / hips) go dynamic in the next build.
  // (CYANIDE ROBE) his cyanide_skin_02, 'her second skin' -- a SEPARATE hero for now: Auto-Rig Pro (voxel bind) + tools/cyanrobe_prep.py: weapon bones, 20 cloth
  // chains (7 round the robe, the sash, the pendant, belt / chest / ear tassels) + thigh colliders, all through clothBuild / clothTick as CYANIDE's own
  { id: 'cyanrobe', name: 'CYAN MYSTIC', lampMount: 'head', danceArm: [34, 20], armOut: [32, 32], armMin: false, /* (measured: forearm + hand vs her torso surface, every frame of every clip -- her puffed sleeves need it) */ file: './models/characters/cyanide_robe.glb?v=' + BUILD, clipsFrom: 'cyber', cloth: true, clothRing: ['fl', 'sl', 'bl', 'b', 'br', 'sr', 'fr'], /* (1491) her skirt panels in order round her (open at the front): held together as one skirt */ leanFix: 9, /* (as CYANIDE: her calm reads 2 deg more forward, but 11 sinks her rifle forearm into her belly) */ poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.517, titleLift: 30, voice: 'cyanide', ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  { id: 'cyan', name: 'CYANIDE (old)', hidden: 1, /* (775+, his: 'CYANIDE BASE can now replace the original CYANIDE') out of the roster -- kept in the repo; a saved pick of her opens CYANIDE BASE (08) */ file: './models/characters/cyanide.glb?v=' + BUILD, clipsFrom: 'cyber', ribbons: true, leanFix: 9, /* (752, his: 'now the NEWEST girl is doing the leaning') measured on the title: her bones lean 6.5 deg forward (PEACHES 4.0, ULTRA -2.9) -- her rig's own spine rest */ poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.517, titleLift: 30, voice: 'cyanide', ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  { id: 'cyber', name: 'CYANIDE CLASSIC', hidden: 1, /* (Dec 8, his: 'we can remove cyanide classic, cyan is the new version' -- out of the roster, kept: other heroes borrow its clips) */ lampMount: 'head', danceArm: [8, 7.5], /* (dance arms: armfit.mjs) */ /* (738) renamed: the new main model took CYANIDE; id kept -- every borrowed hero's clipsFrom */ file: './models/characters/cybergirl.glb?v=' + BUILD, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, titleLift: 30, /* (build 648, his: 'on the start screen she's kind of LOOKING DOWN, like she got bent' -- she alone; the others look appropriately up): her own calm idle bows her head, so on the title her neck + head are turned UP by titleLift degrees */ ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (build 143) HER SUIT (his cyber_girl_outfit_02, rigged with AUTO-RIG PRO -- tools/rig_cyber3.sh; the same clips as CYBER). No hand-posed
  // weapon stances yet (his C4D takes are on the first rig's bones), so she holds guns with the Mixamo gun clips.
  { id: 'cyber2', name: 'CYANIDE SUIT', hidden: 1, /* (his: 'we can remove CYANIDE SUIT' -- out of the roster, kept in the repo) */ file: './models/characters/cybergirl2.glb?v=' + BUILD, poses: './models/characters/cybergirl2_poses.glb?v=' + BUILD, wRoll: Math.PI, ownIdle: true, /* (build 149) her hand-posed stances retargeted onto the suit rig (bake.py) */ kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (build 714; named by him in 727) CYANIDE ULTRA (his newer CYANIDE variant after 03, a candidate replacement for the SUIT -- right after it in the order: models/characters/cyber_suit.glb): the borrowed-clip path like PEACHES (her A-pose rest
  // corrected), the title lift, weapon joints derived, the pistol on the code arm until her own clip comes, CYANIDE's voice, her own spot glow keys (HERO_GLOW.cyberx)
  { id: 'cyberx', name: 'CYAN ULTRA', /* (Dec 8, his: renamed from CYANIDE ULTRA) */ lampMount: 'head', danceArm: [13.5, 14], /* (dance arms: armfit.mjs) */ file: './models/characters/cyber_suit.glb?v=' + BUILD, clipsFrom: 'cyber', poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.517, titleLift: 30, leanFix: 10, /* (735, his: 'she's like leaning ... shifted her weight to her front leg') her mesh's forward lean, corrected */ voice: 'cyanide', skins: [{ name: 'DEFAULT' }, { name: 'ULTIMATE', map: './images/skins/cyber_suit_skin_01.jpg' }], ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (build 303) THE NEW HERO (his cyber_girl_outfit_03 -> tools/mixamo/pack.sh): his mixamorig rig scaled to CYANIDE's height with the scale APPLIED,
  // every clip + his three stance poses baked on (for now retargeted from CYANIDE -- the Mixamo set fitted to HER body replaces them: mixamo_set.js
  // then pack.sh), her weapon joints set to the original's hold in the file itself (measured 14.6 deg / ~8 cm off as authored; tools/mixamo/weaponframe.mjs)
  { id: 'cyber3', name: 'CYANIDE 03', hidden: 1, /* (his, Dec 3: hide CYANIDE 03 -- kept in the repo) */ file: './models/characters/cybergirl3.glb?v=' + BUILD, poses: './models/characters/cybergirl3_poses.glb?v=' + BUILD, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (build 408) YELLOW (placeholder name -- his cyber girl in yellow, the second heroine; colour-coded factions). Bound in an A-POSE in his file (his
  // 45 deg T raise in C4D did not reach the export: rest = stored pose = arms 46 deg down) -> tools/mixamo/pack.sh: to_tpose.py made the T her rest
  // (arms level, palms down, same weights), hero_prep re-aimed her arm / finger bone tails at their children (they still pointed along the old A: the
  // bake's rest alignment put every clip's arms ~40 deg off), the shared clip set + stances baked on, weapon joints derived (no authored ones; the
  // STANDARD GRIP places the guns from her palm anyway). hue: her own HERO HUE band (the yellow-orange armour, not her brown skin)
  { id: 'cyber4', name: 'HONEY', /* (Dec 8, his: renamed from YELLOW) */ lampMount: 'head', danceArm: [11, 14.5], /* (dance arms: armfit.mjs) */ file: './models/characters/cybergirl4.glb?v=' + BUILD, poses: './models/characters/cybergirl4_poses.glb?v=' + BUILD, ownIdle: true, hue: 'yellow', kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (build 628) ROBOTHEAD GUY (his TRIPO model, already on a MIXAMO skeleton in a T: every bone's rest = CYANIDE's, measured -- only the size
  // differs, 1 m tall at a 0.01 armature). No baked clips in his file: CYANIDE's whole set (+ her stance poses) is RETARGETED onto him at load
  // (retargetClips: rest-delta per bone, the hips' path scaled to his legs), sized so his head bone sits at hers (1.517 m), weapon joints
  // derived from her hold (weaponJoints). clipsFrom: the hero whose clips he wears.
  { id: 'robot', name: 'FUSE', voice: 'robot', file: './models/characters/robothead_guy.glb?v=' + BUILD, clipsFrom: 'cyber', poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.517, titleHead: .85, aimHead: 1, stance: { pose_pistol: './models/characters/robothead_pistol.json?v=' + BUILD }, /* (build 661) his Mixamo pistol idle on HIS body (replaces the one-hand code arm) */ faceLamp: { fwd: .24, up: .078, pitch: .12, w: 1.1, len: 6, I: 22 }, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (build 647) PEACHES (his TRIPO model, models/characters/peaches.glb): the same path as ROBOTHEAD -- CYANIDE's clips + stance poses retargeted at load, sized
  // to her head height, weapon joints derived. Her rig rests in an A-POSE: retargetClips turns each limb's rest onto CYANIDE's T first (the C map)
  // (build 662) ROACH (his TRIPO model, models/characters/roach.glb): CYANIDE's clips retargeted like PEACHES (his rest is a POSE: the limb rest correction),
  // the voice 'robot' (a faceless insectoid mech). His four back TUBES (the white 'Mat' primitive) are re-skinned whole to Spine2 and given his body's
  // material (TUBES.mode RIGID / HIDDEN; the perf panel's ROACH TUBES) -- they were skinned to his arms + legs and smeared through him in every clip
  { id: 'roach', name: 'ROACH', lampMount: 'head', danceArm: [1, 3], /* (dance arms: armfit.mjs) */ file: './models/characters/roach.glb?v=' + BUILD, clipsFrom: 'cyber', poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.517, titleLift: 30, voice: 'robot', tubes: 'Mat', ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  { id: 'peaches', name: 'SEVEN', /* (Dec 8, his: the pink-haired eye-patch / 07 shirt girl -- was PEACHES) */ lampMount: 'head', danceArm: [9.5, 11], /* (dance arms: armfit.mjs) */ file: './models/characters/peaches.glb?v=' + BUILD, clipsFrom: 'cyber', stance: { pose_pistol: './models/characters/peaches_pistol.json?v=' + BUILD }, /* (build 660) his Mixamo pistol idle on HER body */ poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.517, titleLift: 30, /* (build 648) her idle is CYANIDE's calm: the same bow, the same lift */ ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (build 851) NEW HERO (his Tripo model, not named yet -- rename the id / file once he is): welded, AUTO-RIG PRO (voxel bind, resolution 9), Mixamo names,
  // the A-pose rest turned to a T (to_tpose.py), weapon joints in both fists, his front APRON on a cloth chain (cloth_base..cloth_3 under the hips) with
  // thigh colliders -- CYANIDE's clips retargeted at load like PEACHES. danceArm / armOut / headY / leanFix measured (the build 851 commit note)
  { id: 'hero_new', name: 'GRIM', voice: 'brute', /* (870) the big bearded brawler: deep throaty grunts (06 VOICES.brute) */ danceArm: [2, 11], armOut: [28, 28], armMin: true, fgNoThumb: true, /* (his 864: 'a big old wide V') armMin: armOut is the least turn out -- an arm already out keeps the clip's pose; fgNoThumb: his thumb cannot clear a gun, the clip's thumb kept */ /* (dance arms: armfit.mjs) */ file: './models/characters/hero_new.glb?v=' + BUILD, clipsFrom: 'cyber', cloth: true, leanFix: 0, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.56, titleLift: 30, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // PINK (his models/characters/pink.glb: Mixamo-named, one skin, no clips; his own two HAIR chains Hair_L_0..13 / Hair_R_0..13 under the Head, 0 = the root):
  // CYANIDE's clips retargeted at load like PEACHES; hairChains: the chains swung by clothBuild / clothTick (head / neck / shoulder / upper-back colliders)
  { id: 'pink', name: 'PEACHES', /* (Dec 8, his: was PINK; the PEACHES name moved here) */ lampMount: 'head', voice: 'cute', /* (914) her own small anime voice (06 VOICES.cute) */ danceArm: [18, 18], /* (906) arms: measured at load (armAuto) */ file: './models/characters/pink.glb?v=' + BUILD, clipsFrom: 'cyber', hairChains: ['Hair_L_0', 'Hair_R_0'], leanFix: 15, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.505, titleLift: 30, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // PINK II (his models/characters/pink_skin_02.glb: PINK in a big hooded CLOAK; the game loads pink_skin_02_game.glb = his file + tools/cloak_rig.mjs's joint chains):
  // its own row, not a `skins` entry (that mechanism swaps a texture on the same mesh; this is another mesh + rig). Cloak: 9 chains round her (cloak_0..8, denser at the back, roots on
  // Spine2, 6 joints each, just under the hood to the hem), the two front buckle tails on their own chains (strap_L / strap_R, off the cloak's front edges), the side
  // straps + D-rings riding the cloak; all on the shared chain sim (SASH) with bodyCaps incl. the arms (bodyArms: her arms hang inside it). The hood stays on the Head.
  { id: 'pink2', name: 'PINK II', lampMount: 'head', danceArm: [32, 32], /* (978) her arms OUT of the cloak in the title dance: her hands showed nowhere */ voice: 'cute', file: './models/characters/pink_skin_02_game.glb?v=' + BUILD, clipsFrom: 'cyber', sashChains: ['cloak_0_0', 'cloak_1_0', 'cloak_2_0', 'cloak_3_0', 'cloak_4_0', 'cloak_5_0', 'cloak_6_0', 'cloak_7_0', 'cloak_8_0', 'strap_L_0', 'strap_R_0'], bodyArms: true, chainTune: { k: 2.6, rootK: 2.4, tipK: .4, cap: .85, maxAng: 70, gk: .85, rootTurn: .3, pad: .05, ring: 1, ringTol: 1.06, ringMin: .7, ringFinal: true, dampK: 1.6, windK: .25 }, /* (960 feedback: 'stiff') a big cloak: softer toward the hem. (1488, Colin: 'her dynamic rigging is really messed up ... horrendous, especially on the dark screen') measured: neighbouring chains tore apart to 2.7x their rest spacing -- the cloak flew as separate ribbons. Now a SHEET: every neighbour link at full strength from 6 % stretch (and no closer than 70 %), stiffer at the shoulders, heavier (more gravity, more damping), a smaller swing, a quarter of the wind -- it reads calm and heavy */ leanFix: 15, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.505, titleLift: 30, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // MOUSSA (his models/characters/moussa.glb: Mixamo rig, bones mixamorig_X under moussa_MIX, one skin, no clips; two SASHES already skinned to their own joint
  // chains, no colliders): CYANIDE's clips retargeted at load like PINK; sashChains: the chain ROOTS swung by the shared chain sim (clothBuild / clothTick, SASH
  // numbers) and pushed out of his body by bone-following capsules measured off his own skin (bodyCaps) + the ground. Cloth = the belt / hip-front sash, Cloth_2_2 = the back one
  { id: 'moussa', name: 'MOUSSA', voice: 'brute', file: './models/characters/moussa.glb?v=' + BUILD, clipsFrom: 'cyber', sashChains: ['Cloth', 'Cloth_2_2'], leanFix: 0, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.56, titleLift: 30, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // RELIC (his models/characters/relic.glb from relic_unrigged.glb, a raw Tripo mesh: no skin): welded, AUTO-RIG PRO (Smart + AI landmarks, body + fingers, voxel bind),
  // Mixamo names (mixamorig_X), the A-pose rest turned to a T (to_tpose.py), his back-pack cables rigid on the spine, + mixamorig_HeadTop_End. His 15 DREADLOCKS are
  // their own material (relic_hair) and one spring chain each (hair_<k>_0..3 under the Head, chains.mjs): hairChains -> the shared chain sim with the head / neck /
  // shoulder / upper-arm capsules (hairCaps), like PINK. His back-pack cables + antenna ride their own bone (relic_pack, under Spine2): rigid with the spine but not
  // TORSO skin, so armAuto / hairCaps measure his body, not a cable hanging at his side. CYANIDE's clips retargeted at load; every default (armAuto 0 / 0, one-hand
  // pistol, gun mount, finger grip, shoulder lamp: no head gear) as is. leanFix -8: his calm clip leaned back 11.6 deg (Hips -> Neck, CYANIDE 3.7): now 3.4
  { id: 'relic', name: 'RELIC', voice: 'male', file: './models/characters/relic_game.glb?v=' + BUILD, /* (Dec 14, Colin: "RELIC has cloth that needs dynamic rigging") relic.glb + 2 chains under the Hips by tools/cloak/panel_rig.mjs (CUT 1.05, BLEND .15): his white front TABARD (tabard_0..3, island 8) + the pink DRAPE at his left hip (drape_0..3, island 1); 338 verts reweighted, rest error .8 mm, nothing else moves. His hair chains + pack (relic_pack) kept as they were */
    sashChains: ['tabard_0', 'drape_0', 'skirt_L_0', 'skirt_R_0'], /* (Dec 14 b2) + his BACK SKIRT: welded into his trousers (one shell, no island at any cut), picked by tools/cloak/_skirt.mjs (behind the legs, .5-1.06 m, past 11 cm off the thigh axis, pink texels) and given two chains (L / R, split at x 0) by panel_rig SEL mode, faded in over its top 25% (BLEND) and out over its bottom 30% (HEM) so the trouser tops under its hem keep their leg weights: 207 verts, rest error .8 mm */ chainTune: { k: 8, rootK: 3.4, tipK: 1.8, cap: .4, maxAng: 36, gk: .4, rootTurn: .85, dampK: 6, windK: .25, colFrom: 2, noSide: true, capLast: 36, selFree: true }, clothSwitch: 'relic',   /* (HAVOC's heavy-panel tune, more damped: Colin hated the bouncy robe -- heavy fabric, calm on select (selFree: no thigh shove standing), swinging with a run / landing) */ clipsFrom: 'cyber', hairChains: Array.from({ length: 15 }, (_, k) => 'hair_' + k + '_0'), leanFix: -8, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.56, titleLift: 30, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // R0-H4 V2 (his models/characters/R0-H4.glb, commit 8375712+: AUTO-RIG PRO + Mixamo names, a 'root' joint over the Hips, A-pose bind): shipped as r0h4.glb =
  // his file with its shoulder / elbow / knee / ankle / WRIST + FINGER joints RE-SEATED on the mesh's own bend points (tools/r0_rig/rebind.mjs: his bones were
  // moved after skinning -- squashed arms, pinched shoulders, kinked wrists) and the rig LIFTED 4.5% (liftroot.mjs: his soles sat below the rig origin, 17 cm into the
  // ground in game). headY 1.54 -> 1.61 m to the beanie top. armOut [0, 0]: armAuto chased a 1 cm right-hand dip no spread clears (it chose 42 deg, the arm splayed); no skull front flap in V2: no chain, no sashChains. MODERATE now, not the big boy: shoulders ~0.6x V1's width, hips at 0.62 of the head
  // height (V1 0.50: longer legs). headY 1.55 -> he stands ~1.68 m to the beanie top (V1 1.75): shorter than the cast, as modelled. His torso half-width is
  // well inside the shared collision box (HALF 0.32) -- no per-hero collision. heft 1.3 (V1 1.6): still heavy steps + landings, less. leanFix 2: idle lean 2.7 deg
  // (CYANIDE 3.7). Arms: armAuto measured 0 / 0 (idle / calm / walk / run clear); the action clips that cross his body (melee_02, swap, slam) as on V1
  { id: 'r0h4', name: 'R0-H4', voice: 'brute', file: './models/characters/r0h4.glb?v=' + BUILD, clipsFrom: 'cyber', armOut: [0, 0], heft: 1.3, leanFix: 2, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.54, titleLift: 30, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (STRETCH, his models/characters/stretch.glb: a TRIPO model on a MIXAMO skeleton -- root + mixamorig_* 54 joints with fingers, 1 m tall at a 0.01 armature,
  // Draco, one 362 KB WebP; no clips in the file): the borrowed-clip path like MOUSSA / RELIC -- CYANIDE CLASSIC's whole set + stance poses retargeted at load,
  // sized by headY, weapon joints derived + seated by the GUN MOUNT STANDARD, armAuto, skinOrphans, the one-hand pistol. No voice of his own yet: the generic
  // male grunts (voice 'male'); his VO code 'st' waits in VO_PENDING (06) until his lines exist.
  { id: 'stretch', name: 'STRETCH', voice: 'male', file: './models/characters/stretch.glb?v=' + BUILD, clipsFrom: 'cyber', leanFix: 0, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.56, titleLift: 30, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // BUNNY (his models/characters/bunny_rigged_ARP.glb: a TRIPO mesh he rigged with AUTO-RIG PRO, ARP names, no root, 1 m, a 2K jpeg): shipped as bunny.glb after
  // tools/arp_prep.py (c_ fingers, weapon_root_left/right + tips in both palms, 1.75 m) -> pipeline arp2mix.py (mixamorig_*) -> rootfix.py (root over the Hips,
  // feet at 0) -> webp + Draco (532 KB). Joints sit on her mesh's bend points (shoulder .4%, elbow 2%, wrist .5%, knee 2.3%, ankle .5% of the head height).
  // Robotic arms + lower legs, a bunny headset (its ears are why her head bone is 1.43 of her 1.75 m). The borrowed-clip path like STRETCH; skins: SKIN DROP-IN
  // (images/skins/bunny/1.webp, 2.webp, ... appear on their own: 08 skinFind).
  { id: 'bunny', name: 'BUNNY', skinFirst: 1, /* (1514, his: the white-armour skin is her new standard: images/skins/bunny/1.webp leads, her original texture follows as ORIGINAL) */ voice: 'cute', danceArm: [18, 18], danceRelax: ['Left'], /* (on 1308: 'her hand is janky' on the title) her free hand relaxed: 07 danceRelax */ /* (his: her free hand in the thigh in the title dance) measured over the whole loop (work/bdance): 0 deg = forearm 6.6 / 8.7 cm INSIDE the thigh; 18 = clear by ~3 cm every frame */ file: './models/characters/bunny.glb?v=' + BUILD, clipsFrom: 'cyber', leanFix: 0, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.5, titleLift: 30, ownIdle: true, skins: [{ name: 'DEFAULT' }], kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // BUNNY BASE (his models/characters/bunny_bare_rigged.glb: 'an even more bare version of bunny ... where we'd start with every character'): the same pipeline as
  // BUNNY -> bunny_base.glb (391 KB). A DEV hero (dev: true): in the roster only with DEV UNLOCK ALL on (perf COSMETICS, then reload). Her own Tripo mesh (9586 verts,
  // her own UVs: BUNNY's skins do NOT line up on her), her own ARP rig: the same bones + A-pose, proportions within ~1-2% of BUNNY's (docs/CUSTOMIZATION.md).
  { id: 'bunnybase', name: 'BUNNY BASIC', hidden: true, /* (1514, his: off the select screen for now, even with DEV UNLOCK ALL; kept in code) (1516) back with perf COSMETICS: SHOW BUNNY BASIC ON */ /* (Dec 8, his: renamed from BUNNY BASE) */ /* (Colin wants to compare it: in the roster for everyone) */ dev: false, danceArm: [18, 18], /* (1345: her lowered hand cut her thigh on the title) BUNNY's measured spread: the same body */ voice: 'cute', file: './models/characters/bunny_base.glb?v=' + BUILD, clipsFrom: 'cyber', leanFix: 0, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.5, titleLift: 30, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (Dec 10) RODEO (his models/characters/rodeo.glb, commit e262353): a TRIPO model on a MIXAMO skeleton (root + mixamorig_* 54 joints with fingers, no
  // clips of his own, one 2K WebP map -> 1K at load like every non-heroine), onboarded as STRETCH was: CYANIDE's clips retargeted (clipsFrom), the arm spread
  // measured at load (armAuto), weapon joints derived + re-seated by the gun mount standard, the one-hand pistol, the melee blade aim, the down-shot arms.
  { id: 'rodeo', name: 'RODEO', voice: 'peaches', /* (a cowgirl: a heroine's voice set until her own lines land) */ file: './models/characters/rodeo_game.glb?v=' + BUILD, /* (Dec 10) + her hip SASH's two tails as chains (tools/cloak/tails_rig.mjs; his rodeo.glb kept) */
    sashChains: ['sash_F_0', 'sash_B_0'], clipsFrom: 'cyber', leanFix: 0, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.5, titleLift: 30, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (Dec 10) HAVOC (his models/characters/havoc.glb, commit f0dc76d): the same TRIPO-on-MIXAMO kind as RODEO (54 joints with fingers, no own clips, one 2K
  // WebP map -> 1K at load), onboarded the same way.
  { id: 'havoc', name: 'HAVOC', voice: 'yellow', lampMount: 'posts', lampPosts: { bone: 'Shoulder', up: .012, fwd: 0 }, /* (Dec 10, his: her two lamps on the tops of her backpack posts -- 09 postLamps measures each post's tip off her skin) */ /* (an armoured heroine: a heroine's voice set until her own lines land) */ file: './models/characters/havoc_game.glb?v=' + BUILD,
    /* (Dec 10, his: "Havoc has at least some fabric in the front, if not in the back too ... she definitely should get some dynamic fabric") her LOINCLOTH: the front
       panel (hips-skinned) + the back strip (it was skinned to her LEFT thigh) are part of her body mesh -- tools/cloak/panel_rig.mjs cut the mesh under her belt
       (CUT .56), found each as its own island, and gave each a 4-joint chain under her Hips (skirt_F / skirt_B; Dec 10 b: the front panel SPLIT at the crotch into skirt_FL / skirt_FR, shared by side over a 1 cm band, so a lifted thigh pushes one half and passes between them), its top 15% blending into the belt's own
       weights (no seam). The sash sim with her thigh / hip colliders, stiffer + damped harder than the default (it hangs BETWEEN her thighs: a soft panel was whipped into them on a run), folds capped at 40 deg.
       Perf LOOK: HAVOC CLOTH DYNAMIC / STATIC. */
    sashChains: ['skirt_FL_0', 'skirt_FR_0', 'skirt_B_0'], chainTune: { k: 8, rootK: 3, tipK: 1.6, cap: .4, maxAng: 40, gk: .35, rootTurn: .85, dampK: 4.5, windK: .4, colFrom: 2, noSide: true, capLast: 40, selFree: true }, clothSwitch: 'havoc',   /* (tuned live on her runs / vault / slide: the sash defaults whipped it 40-105 deg with joints 13-16 cm inside a thigh. Stiffer + damped; rootTurn .85 = the panel swings from the belt as one piece; colFrom 2 = the joint at the belt is never shoved by a thigh lifting through it; noSide = no keep-in-front plane (it fought the thigh push: joints stuck inside); selFree = on the select stage no body colliders (standing in her title idle the thigh colliders shoved the front-left half 3-6 cm aside, 22-40 deg -- Colin's frame 2; free it hangs within 2 deg); capLast 40 = the fold cap again after the body (a fresh 180 turn / a vault folded it 60-90 deg for a moment; costs ~0.5-3 cm of thigh clearance there)) */ clipsFrom: 'cyber', leanFix: 0, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.5, titleLift: 30, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (Dec 10) BUG (his models/characters/bug.glb, commit 1e04aa0): the same TRIPO-on-MIXAMO kind (no HeadTop_End), + two ANTENNA chains off the head
  // (antenna_R -> Joint .. Joint_11 -> tip, antenna_L -> Joint_12 ..) on the sash verlet: stiff springs, little gravity, a tight swing -- they keep their shape
  // and bob with her motion (chainTune). Onboarded like RODEO / HAVOC.
  { id: 'bug', name: 'BUG', voice: 'cute', /* (a bee-girl: the small anime voice set until her own lines land) */ file: './models/characters/bug.glb?v=' + BUILD, clipsFrom: 'cyber', leanFix: 0, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.5, titleLift: 30, ownIdle: true,
    sashChains: ['antenna_R', 'antenna_L'], chainTune: { k: 9, rootK: 2.2, tipK: .7, gk: .15, maxAng: 35, cap: .9 }, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (Dec 10) MAMMOTH (his models/characters/mammoth.glb, commit 13f62c2): a big guy -- yellow fur-hood parka, glasses, headphones round his neck, pink mammoth
  // tee. The same TRIPO-on-MIXAMO kind as RODEO / HAVOC / BUG (54 joints with fingers, no own clips, one 2K WebP colour map -> 1K at load), onboarded the same
  // way: CYANIDE's clips, every new-hero default (weapon joints, armAuto, the one-hand pistol, blade aim, down-shot arms, IDLE FEET PLANT, KTX2 copy). Voice:
  // the brute set (no lines yet: VO_PENDING). Head lamps (he wears headphones). Accent / select colour #ffc83a.
  { id: 'mammoth', name: 'MAMMOTH', voice: 'brute', lampMount: 'head', danceArm: [15, 10], /* (select dance: arms -1.3 / -2.7 cm into him, groove -4.8 left; 12 left the groove's left arm at -0.1) */ file: './models/characters/mammoth.glb?v=' + BUILD, clipsFrom: 'cyber', leanFix: 0, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.68, /* (a big guy: ~1.61 m to the head in game, the tallest) */ titleLift: 30, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (Dec 13) KILO (his models/characters/kilo.glb, commit 123be96; Colin: "he's a big boy"): the same TRIPO-on-MIXAMO kind as MAMMOTH (52 joints with fingers,
  // no own clips, one 2K WebP colour map -> 1K at load), onboarded the same way from MAMMOTH's big-body row: CYANIDE's clips retargeted to him, every
  // new-hero default (weapon joints derived + re-seated, armAuto clearance, the one-hand pistol, IDLE FEET PLANT, head lamps), the KTX2 copy. Voice: the
  // brute set (no lines yet: VO_PENDING). Select dance: pump (the big-body one).
  { id: 'kilo', name: 'KILO', voice: 'brute', lampMount: 'head', ohElbow: 20, /* (one-hand pistol: level aim 15-35 deg clears the forearm ~5 cm off his chest plate; aimed up, the forearm beside his shoulder plate keeps a 2.2-2.4 cm nearest gap) */ danceArm: [10, 6], /* (select dance: arms -2.8 / -0.9 cm into him) */ file: './models/characters/kilo.glb?v=' + BUILD, clipsFrom: 'cyber', leanFix: 0, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.68, titleLift: 30, ownIdle: true, heft: 1.6, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // BUNNY MIX (the SEGMENT SWAP prototype, docs/CUSTOMIZATION.md): BUNNY BASE with BUNNY's robotic RIGHT FOREARM swapped in (tools/fx -> work: segswap.mjs: the base's
  // forearm-R triangles cut by dominant bone, the donor's re-seated into the base's bind space bone by bone, skinned to her skeleton; its own material = 2 draws). DEV hero.
  { id: 'bunnymix', name: 'BUNNY MIX', /* (his, Dec 13: 'just make it one of her skins') a normal BUNNY skin now, no DEV UNLOCK needed */ danceArm: [18, 18], /* (1345) BUNNY's measured title spread: the same body */ voice: 'cute', file: './models/characters/bunny_mix.glb?v=' + BUILD, clipsFrom: 'cyber', leanFix: 0, poses: './models/characters/cybergirl_poses.glb?v=' + BUILD, headY: 1.5, titleLift: 30, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
]; const ROSTERF = (() => { const ls = k => { try { return localStorage.getItem(k) === '1'; } catch (e) { return false; } }; return { dev: (typeof COS !== 'undefined' && COS.dev) || ls('santa.cosdev'), bb: ls('santa.showbb') }; })();
/* (1516) the roster is fixed at boot: DEV UNLOCK ALL (dev heroes: BUNNY MIX) and SHOW BUNNY BASIC (perf COSMETICS, santa.showbb, default OFF -- his: 'off the normal roster but switchable back')
   both RELOAD the page when flipped (03f), so the list is rebuilt with them; read straight from storage so the order the parts load in can't drop them */
/* (1579, his: SKINS = VARIANT MODELS OF ONE HERO) a skin can be a whole other model of the same hero: the roster shows ONE card per hero (the LEAD), the skin arrows
   flip through the lead's texture skins + every variant model (08 hvarList / hvarPick). The chosen variant (santa.var.<lead>) is what is shown + loads into play.
   Perf PLAYER & MOVES: HERO VARIANTS ON / OFF (santa.hvar, a reload; OFF = the old roster, each a hero of its own) */
const HVAR = { on: (() => { try { return localStorage.getItem('santa.hvar') !== '0'; } catch (e) { return true; } })(),
  g: { cyanb: ['cyanb', 'cyanrobe', 'cyber2', 'cyberx', 'cyber', 'cyber3', 'cyan'], bunny: ['bunny', 'bunnybase', 'bunnymix'], pink: ['pink', 'pink2'] }, lead: {} };
if (HVAR.on) for (const L in HVAR.g) for (const v of HVAR.g[L]) HVAR.lead[v] = L;
function hvarDefs(lead) { return (HVAR.on && HVAR.g[lead] || [lead]).map(id => CHARS_ALL.find(c => c.id === id)).filter(c => c && (!c.dev || ROSTERF.dev)); } /* a dev variant (BUNNY MIX): only with DEV UNLOCK ALL */
function hvarCur(lead) { if (lead && lead.id) lead = lead.id; const L = hvarDefs(lead); let v = null; try { v = localStorage.getItem('santa.var.' + lead); } catch (e) {} return L.find(c => c.id === v) || L[0] || CHARS_ALL.find(c => c.id === lead); }
function hvarLeadOf(id) { return HVAR.lead[id] || id; }
/* (SANTA b101) THE ROSTER: SANTA (the default) + the RED and BROWN ELF (b123). CHARS_ALL keeps the clip donors. CHARS_ALL keeps the clip donors (clipsFrom). */
const SANTA_ROSTER = ['santa', 'elf_red', 'elf_brown'];
const CHARS = CHARS_ALL.filter(c => SANTA_ROSTER.includes(c.id) && (HVAR.lead[c.id] ? HVAR.lead[c.id] === c.id : (c.id === 'bunnybase' ? ROSTERF.bb : !c.hidden)) && (!c.dev || ROSTERF.dev));   /* (BUNNY BASE) a dev hero: only with DEV UNLOCK ALL */
// RETARGET (build 628): clips authored on one mixamorig skeleton played on another. Per bone, with R = the rest WORLD (model-space) rotation:
// the target's world rotation follows the source's world delta from rest -- Wt = Ws * Rs^-1 * Rt -- which, through the chain, is a purely LOCAL
// per-key map: Lt = (Rtp^-1 * Rsp) * Ls * (Rs^-1 * Rt) (p = parent). No per-frame sampling. Only rotations carry over (the source's bone
// translations / scales are HER proportions); the hips' path is scaled by the ratio of the two rest hip offsets, so the feet keep their stride.
function retargetClips(srcScene, anims, tgtScene, cache) {
  const restW = sc => { sc.updateMatrixWorld(true); const qi = sc.getWorldQuaternion(new THREE.Quaternion()).invert(), m = new Map(); sc.traverse(o => { if ((o.isBone || /^root$/.test(o.name)) && !m.has(o.name)) m.set(o.name, { o, w: qi.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion())) }); }); return m; }; /* (1628) the FIRST of a name: HONEY's jet pack hangs under her Spine2 carrying its OWN 'mixamorig_Spine2' -- the last-found copy won, and every bone above her Spine2 was 91.5 deg off (skates: arms ~90, head ~95) */
  const map = cache && cache.map || new Map(), id = new THREE.Quaternion(); if (cache && !cache.map) cache.map = map;
  if (!map.size) { const S = restW(srcScene), T = restW(tgtScene);
    // (build 647, PEACHES: her rig rests in an A-POSE, arms ~45 deg down, where CYANIDE's rests in a T): a rest-delta alone carries that offset into every clip
    // (her hands sank into her hips). Each LIMB bone's rest is first turned onto the source's -- C: the turn taking the target bone's rest direction (bone ->
    // child) onto the source's, in model space; a bone with no shared child (hand, foot, fingers) takes its parent's C; spine / neck / head / hips keep theirs.
    // The target then reads as resting in the source's pose: Wt = Ws * Rs^-1 * (C * Rt). Identical rests (ROBOTHEAD) give C = identity.
    const C = new Map(), LIMB = /(Shoulder|Arm|ForeArm|Hand|UpLeg|Leg|Foot|ToeBase|Toe_End|Thumb\d|Index\d|Middle\d|Ring\d|Pinky\d)$/;
    /* (1626) cache.modelDirs: the rest directions read in each scene's MODEL frame (C is applied to model-space rests) -- a hero whose scene carries a world turn
       (the cybergirl rigs) got C from WORLD directions and every limb was off by that turn (skates: arms 100-120 deg). Opt-in (the skate clips); the dance keeps its fits */
    const qiS = srcScene.getWorldQuaternion(new THREE.Quaternion()).invert(), qiT = tgtScene.getWorldQuaternion(new THREE.Quaternion()).invert();
    const wp = (M, o) => { const v = o.getWorldPosition(new THREE.Vector3()); if (cache && cache.modelDirs) { const sc = M === S ? srcScene : tgtScene; v.sub(sc.getWorldPosition(new THREE.Vector3())).applyQuaternion(M === S ? qiS : qiT); } return v; }, walk = o => { const n = o.name, t = T.get(n), sb = S.get(n);
      if (t && sb && LIMB.test(n)) { const kid = o.children.find(c => c.isBone && S.has(c.name)); let c = null;
        if (kid) { const dt = wp(T, kid).sub(wp(T, o)), ds = wp(S, S.get(kid.name).o).sub(wp(S, sb.o)); if (dt.lengthSq() > 1e-12 && ds.lengthSq() > 1e-12) c = new THREE.Quaternion().setFromUnitVectors(dt.normalize(), ds.normalize()); }
        C.set(n, c || (o.parent && C.get(o.parent.name)) || id.clone()); }
      for (const ch of o.children) walk(ch); };
    walk(tgtScene);
    // (build 735) a rig whose MESH leans (CYANIDE ULTRA: her modelled torso pitches 8.5 deg forward over her pelvis -- CYANIDE's leans back 7.5, PEACHES' 6.4, measured --
    // so the same bone pose read 'leaning, weight on her front leg'): cache.lean (deg, def.leanFix) turns her spine / neck / head chain BACK as a rest correction, in every clip
    if (cache && cache.lean) { const lq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -cache.lean * Math.PI / 180); for (const [n] of T) if (/(Spine|Spine1|Spine2|Neck|Head)$/.test(n)) C.set(n, lq.clone()); }
    const vr = (n, w) => C.has(n) ? C.get(n).clone().multiply(w) : w.clone(); // the target's rest, as if posed like the source's
    for (const [n, t] of T) { const s = S.get(n); if (!s || /^weapon_/.test(n)) continue; // (CYANIDE ROBE) weapon joints are never driven by a borrowed clip or stance: weaponJoints seats them (the aim reads the barrel off them)
    const tp = T.get(t.o.parent && t.o.parent.name), sp = S.get(s.o.parent && s.o.parent.name);
    // (build 662, ROACH: his hips hang straight off the Armature, no 'root' node -- the axis turn sits on the hips instead): a parent that is no bone still
    // has a frame -- its model-space rotation -- so A is never left as the identity for a hips whose parents differ
    const pw = (M, sc, o) => { const e = o.parent && M.get(o.parent.name); if (e) return e.w; sc.updateMatrixWorld(true); const qi = sc.getWorldQuaternion(new THREE.Quaternion()).invert(); return o.parent ? qi.multiply(o.parent.getWorldQuaternion(new THREE.Quaternion())) : new THREE.Quaternion(); };
    const A = tp ? vr(t.o.parent.name, tp.w).invert().multiply(pw(S, srcScene, s.o)) : pw(T, tgtScene, t.o).invert().multiply(pw(S, srcScene, s.o)), B = s.w.clone().invert().multiply(vr(n, t.w));
    map.set(n, { A, B, k: n.endsWith('Hips') ? t.o.position.length() / Math.max(1e-6, s.o.position.length()) : 0 }); } }
  const q = new THREE.Quaternion();
  return anims.map(c => { const tracks = [];
    for (const tr of c.tracks) { const i = tr.name.lastIndexOf('.'), bn = tr.name.slice(0, i), prop = tr.name.slice(i + 1), M = map.get(bn); if (!M) continue;
      if (prop === 'quaternion') { const v = new Float32Array(tr.values.length);
        for (let j = 0; j < v.length; j += 4) { q.fromArray(tr.values, j); q.premultiply(M.A).multiply(M.B).normalize().toArray(v, j); }
        tracks.push(new THREE.QuaternionKeyframeTrack(tr.name, tr.times.slice(), v)); }
      else if (prop === 'position' && M.k) { const v = new Float32Array(tr.values.length), p = new THREE.Vector3(); // the hips' path: into the target parent's frame (A), scaled to its legs
        for (let j = 0; j < v.length; j += 3) p.fromArray(tr.values, j).applyQuaternion(M.A).multiplyScalar(M.k).toArray(v, j); tracks.push(new THREE.VectorKeyframeTrack(tr.name, tr.times.slice(), v)); } }
    return new THREE.AnimationClip(c.name, c.duration, tracks); });
}
// (build 894, his: PEACHES' collar piece "rigged weird" -- it hung in the air above + in front of her face while she moved). Measured: 36 verts of her neck
// piece were skinned 100% to 'neutral_bone', a bone hanging off the Armature (not under the hips) that no clip drives -- they stayed at the bind spot while
// the body moved. skinOrphans, every hero at load: a vertex weighted to a bone with no Hips above it (cloth chains already hung on the hips by clothBuild)
// loses that weight; a vertex left with none takes its piece's ONE shared weight set (so a rigid piece stays rigid): the mean of each vert's nearest
// properly-skinned neighbour, the arm bones dropped when the piece sits on the trunk (her collar: Neck / Spine1 / Spine2, not the shoulders). rec.orphans: the count
function skinOrphans(sc) { let n = 0; sc.updateMatrixWorld(true);
  sc.traverse(sk => { if (!sk.isSkinnedMesh) return; const B = sk.skeleton.bones, ok = B.map(b => { for (let o = b; o; o = o.parent) if (o.isBone && /Hips$/.test(o.name)) return true; return false; });
    if (ok.every(Boolean)) return; const SI = sk.geometry.attributes.skinIndex, SW = sk.geometry.attributes.skinWeight, P = sk.geometry.attributes.position, N = SI.count;
    const bad = new Uint8Array(N), lost = [], groups = new Map();
    for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) if (SW.getComponent(i, k) > 0 && !ok[SI.getComponent(i, k)]) bad[i] = 1;
    for (let i = 0; i < N; i++) { if (!bad[i]) continue; n++; let t = 0, ob = -1;
      for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k), j = SI.getComponent(i, k); if (w > 0 && !ok[j]) { SW.setComponent(i, k, 0); ob = j; } else t += w; }
      if (t > 1e-4) { for (let k = 0; k < 4; k++) SW.setComponent(i, k, SW.getComponent(i, k) / t); continue; }
      if (!groups.has(ob)) groups.set(ob, []); groups.get(ob).push(i); }
    for (const vs of groups.values()) { const acc = new Map();
      for (const i of vs) { let bj = -1, bd = Infinity; const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        for (let j = 0; j < N; j++) { if (bad[j]) continue; const d = (P.getX(j) - x) ** 2 + (P.getY(j) - y) ** 2 + (P.getZ(j) - z) ** 2; if (d < bd) { bd = d; bj = j; } }
        if (bj >= 0) for (let k = 0; k < 4; k++) { const w = SW.getComponent(bj, k); if (w > 0) { const b = SI.getComponent(bj, k); acc.set(b, (acc.get(b) || 0) + w); } } }
      const tot = [...acc.values()].reduce((a, b) => a + b, 0), trunk = [...acc].filter(([b]) => /(Hips|Spine\d?|Neck|Head)$/.test(B[b].name)).reduce((a, [, w]) => a + w, 0);
      if (trunk > .25 * tot) for (const b of [...acc.keys()]) if (/(Shoulder|Arm|Hand)/.test(B[b].name)) acc.delete(b);
      const top = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4), s = top.reduce((a, [, w]) => a + w, 0) || 1, hb = B.findIndex(b => /Hips$/.test(b.name));
      for (const i of vs) for (let k = 0; k < 4; k++) { SI.setComponent(i, k, top[k] ? top[k][0] : 0); SW.setComponent(i, k, top[k] ? top[k][1] / s : (k || top.length ? 0 : 1)); if (!top.length && !k) SI.setComponent(i, 0, Math.max(0, hb)); } }
    SI.needsUpdate = SW.needsUpdate = true; });
  return n; }
// (build 769, his: "on the title screen they'll be dancing ... and when you destroy a base, the words come on screen, a quick little jig") HIS DANCES: Mixamo takes
// made on ROBOTHEAD's rig (animations/dance_01.fbx), converted once by work/rh/dconv.mjs into a compact clip + that rig's REST (models/characters/dance_*.json:
// int16 bone turns at 30 fps; the FBX root's own motion folded into the hips -- its drop is the bounce that keeps the feet on the floor). Every hero retargets
// it at load through retargetClips from that rest (her leanFix applied; the hips path scaled to her legs), as rec.act.dance. DANCE.bpm: the take's bounce,
// measured (hips height autocorrelation); DANCE.song: chopped_classical_funk.mp3's tempo, measured (spectral flux) -- the title plays the dance at song / bpm.
const DANCE = { url: './models/characters/dance_01.json?v=' + BUILD, name: 'dance', bpm: 82.5, song: 90, p: null };
/* (Colin, Dec 11: "I want to import a couple more dances from Mixamo ... some really subtle ones ... if you stay idle long enough they just start doing a little
   boogie, or ... music boxes ... and a few more for the character select screen so different characters have different dances") MORE DANCES: from his
   retarget-anims library (Mixamo on Y Bot), picked by MEASURE (163 dance-tagged takes: in place, hands below the head, the lowest bone-turn energy, then by
   eye) and converted by tools/dance/lib2dance.mjs into the same compact format as dance_01. Each loads only when a hero first needs it. */
const DANCES = { dance_01: DANCE, shuffle: { url: './models/characters/dance_shuffle.json?v=' + BUILD, src: 'Shuffling' }, twist: { url: './models/characters/dance_twist.json?v=' + BUILD, src: 'Twist Dance' },
  groove: { url: './models/characters/dance_groove.json?v=' + BUILD, src: 'Hip Hop Dancing 13', armOut: 12, headUp: .35 }, pump: { url: './models/characters/dance_pump.json?v=' + BUILD, src: 'Hip Hop Dancing 20', armOut: 10 },
  bounce: { url: './models/characters/dance_bounce.json?v=' + BUILD, src: 'Silly Dancing', armOut: 16 }, /* armOut (deg): measured -- the hands through the hips by 4-10 cm on HONEY / PEACHES / BUG (bounce), 3-4 cm (groove), 5 (pump) */ happy: { url: './models/characters/dance_happy.json?v=' + BUILD, src: 'Happy Idle' } };
/* (Colin on 1644: "some are erratic ... subtle grooves") CALM DANCES. Measured, the bone turn speed of each take (mean over the body, fingers out): dance_01 20 deg/s,
   happy 39, groove 58, bounce 79, twist 71, pump 87, shuffle 99 -- the new takes ran 3-5x the old one. Every select dance (act 'groove') is now built with each
   bone's turn from the take's OWN MEAN POSE scaled to DAMT.k (perf DANCE AMOUNT, default .5; the hips path too) -- the mean, not the bind T-pose, so the arms
   stay where the dance holds them, only the swing halves (dance_01 itself, already calm, is left as it was) -- and played at DSPD.k (perf DANCE SPEED, default .75) x the take's own speed (the fast ones lower).
   PER HERO / ONE (santa.seldance) stays the full revert: the main 'dance' act is untouched. */
const DAMT = { k: (() => { try { const v = +localStorage.getItem('santa.damt'); return v > 0 && v <= 1 ? v : .5; } catch (e) { return .5; } })() };
const DSPD = { k: (() => { try { const v = +localStorage.getItem('santa.dspd'); return v > 0 && v <= 1.5 ? v : .75; } catch (e) { return .75; } })(), per: { shuffle: .75, pump: .85, bounce: .9 } };
function danceSpeed(key) { return key === 'dance_01' ? DANCEB.rate() : DSPD.k * (DSPD.per[key] || 1); } /* dance_01 (the old tried-and-true, 20 deg/s) as it always played: full, at the song's tempo */
function danceCalm(c, k) { if (k >= .999) return; const q = new THREE.Quaternion(), m = new THREE.Quaternion();
  for (const t of c.tracks) { const v = t.values, n = v.length;
    if (/\.quaternion$/.test(t.name)) { let x = 0, y = 0, z = 0, w = 0; const r = [v[0], v[1], v[2], v[3]]; for (let j = 0; j < n; j += 4) { const sg = v[j] * r[0] + v[j + 1] * r[1] + v[j + 2] * r[2] + v[j + 3] * r[3] < 0 ? -1 : 1; x += sg * v[j]; y += sg * v[j + 1]; z += sg * v[j + 2]; w += sg * v[j + 3]; }
      m.set(x, y, z, w).normalize(); for (let j = 0; j < n; j += 4) { q.fromArray(v, j); m.clone().slerp(q, k).toArray(v, j); } }
    else if (/\.position$/.test(t.name)) { const mu = [0, 0, 0]; for (let j = 0; j < n; j += 3) for (let a = 0; a < 3; a++) mu[a] += v[j + a] * 3 / n; for (let j = 0; j < n; j += 3) for (let a = 0; a < 3; a++) v[j + a] = mu[a] + (v[j + a] - mu[a]) * k; } } }
/* SELECT DANCES: each hero's own (his personality; neighbours on the select carousel never share one -- checked at boot, SELDANCE.clash). Unlisted = dance_01. */
const SELDANCE = { per: (() => { try { return localStorage.getItem('santa.seldance') !== 'ONE'; } catch (e) { return true; } })(),
  map: { cyanb: 'groove', cyanrobe: 'twist', cyberx: 'pump', cyber4: 'bounce', robot: 'dance_01', roach: 'shuffle', peaches: 'twist', hero_new: 'pump', pink: 'bounce', pink2: 'groove',
    moussa: 'shuffle', relic: 'dance_01', r0h4: 'pump', stretch: 'shuffle', bunny: 'bounce', bunnybase: 'twist', rodeo: 'shuffle', havoc: 'groove', bug: 'bounce', mammoth: 'pump', kilo: 'pump', bunnymix: 'twist' } };
/* (Colin, Dec 12: "he needs to film every hero ... ONLY TWO dances for now: the one HAVOC uses (his favourite) and the ORIGINAL one everyone used") SELECT DANCES: TWO
   (default): the roster alternates groove / dance_01 in SELDANCE.map's order (HAVOC groove); ALL = the per-hero variety (twist / pump / bounce / shuffle -- kept,
   unused). Perf SELECT DANCE POOL: TWO / ALL (santa.seldpool). */
SELDANCE.pool = (() => { try { return localStorage.getItem('santa.seldpool') || 'TWO'; } catch (e) { return 'TWO'; } })();
SELDANCE.two = (() => { const o = {}; Object.keys(SELDANCE.map).forEach((id, i) => { o[id] = i % 2 ? 'dance_01' : 'groove'; }); o.havoc = 'groove'; o.robot = o.r0h4 = o.roach = 'dance_01'; /* (1751) the bulky ones: groove's gun-hand crossing stays 1.3-3.7 cm in them even at the bake's cap; clear on the original */ return o; })();
function heroDance(id) { return (SELDANCE.pool === 'TWO' ? SELDANCE.two[id] : SELDANCE.map[id]) || 'dance_01'; }
function danceSrc(key = 'dance_01') { const D = DANCES[key] || DANCE; return D.p || (D.p = fetch(D.url).then(r => r.json()).then(J => {
  const g = new THREE.Group(), bs = J.rig.map(r => { const b = new THREE.Bone(); b.name = r[0]; b.position.set(r[2], r[3], r[4]); b.quaternion.set(r[5], r[6], r[7], r[8]); b.scale.set(r[9], r[10], r[11]); return b; });
  J.rig.forEach((r, i) => (r[1] >= 0 ? bs[r[1]] : g).add(bs[i])); g.updateMatrixWorld(true);
  const un = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const times = new Float32Array(J.n); for (let i = 0; i < J.n; i++) times[i] = i / J.fps; const tracks = [];
  for (const [bn, s] of Object.entries(J.q)) { const a = new Int16Array(un(s)), v = new Float32Array(a.length); for (let i = 0; i < a.length; i++) v[i] = a[i] / 32767; tracks.push(new THREE.QuaternionKeyframeTrack(bn + '.quaternion', times, v)); }
  const hips = J.rig.find(r => /Hips$/.test(r[0])); if (hips && J.hp) tracks.push(new THREE.VectorKeyframeTrack(hips[0] + '.position', times, new Float32Array(un(J.hp))));
  return { rig: g, armOut: D.armOut || 0, headUp: D.headUp, clip: new THREE.AnimationClip(D === DANCE ? DANCE.name : 'dance_' + key, J.dur, tracks) }; }).catch(e => { console.warn('dance', key, e); return null; })); }
danceSrc(); // (fetched once, at boot)
// ARMS (his: "all the home-screen dancers need their arms adjusted, other than ROBOTHEAD ... he looks perfect"): the retarget gives every heroine ROBOTHEAD's
// arm ANGLES (measured: within 2 deg), but his arms hang out round a 0.35 m jacket -- on her 0.18-0.26 m shoulders over wider hips the same angle put her
// hands ON her hips / thighs. def.danceArm [left, right] (deg): each upper arm turned OUT (about her rest's forward axis, in the shoulder's frame) so her hands
// clear her hips by his gap -- measured per hero by work/rh/armfit.mjs (the hand's lateral gap to her own skin at its height, mean over the take = his)
function danceArms(rec, c, deg) { rec.scene.updateMatrixWorld(true); const qi = rec.scene.getWorldQuaternion(new THREE.Quaternion()).invert();
  for (const [i, side] of [[0, 'Left'], [1, 'Right']]) { const th = (deg[i] || 0) * Math.PI / 180; if (!th) continue; let arm = null; rec.scene.traverse(o => { if (!arm && o.isBone && new RegExp(side + 'Arm$').test(o.name)) arm = o; }); if (!arm) continue;
    const tr = c.tracks.find(t => t.name === arm.name + '.quaternion'); if (!tr) continue;
    const pw = qi.clone().multiply(arm.parent.getWorldQuaternion(new THREE.Quaternion())), restPw = rec.restMQ && rec.restMQ.get(arm.parent.name) || pw; // the shoulder's REST, model space
    const ax = new THREE.Vector3(0, 0, 1).applyQuaternion(restPw.clone().invert()).normalize(), r = new THREE.Quaternion().setFromAxisAngle(ax, (side === 'Left' ? 1 : -1) * th), q = new THREE.Quaternion();
    for (let j = 0; j < tr.values.length; j += 4) { q.fromArray(tr.values, j); q.premultiply(r).normalize().toArray(tr.values, j); } } }
// (his, on 1308: BUNNY's 'hand is messed up on the start screen ... janky') the title dance's FINGERS are ROBOTHEAD's: his robot hands hang open + splayed, the
// wrist cocked back -- on her the free hand hid in her thigh until danceArm 18 brought it out. def.danceRelax ['Left'|'Right']: that hand's finger tracks
// become ONE relaxed curl (DRELAX.curl deg per joint, about the knuckle line in each finger's own rest frame, the way that closes toward the thumb) and its
// wrist track is pulled DRELAX.wrist of the way back to the straight (rest) wrist. Only the title dance; the gun hand keeps its clip.
/* (Colin on 1345, BUNNY BASE: the off hand is "a kinked alien / raptor claw" on the title + in the grenade throw) DEFAULT for every hero now: the title dance's
   free (left) hand relaxed (def.danceRelax: false opts out), and the THROW clip's off hand OPEN (DRELAX.open: a guiding hand) -- the retargeted finger tracks
   (clipsFrom heroes wear another rig's fingers) kink on a body whose finger bones rest differently */
// (1385, Colin on BUNNY's pistol idle: "the off hand's fingers look bad -- the same claw") STANCE RELAX: the off (left) hand's fingers on the standing / walking /
// running clips take the relaxed curl too (07 danceRelax, fingers only: the wrist keeps the clip's). Not the stance poses (pose_*: the rifle's support hand
// grips). Perf PLAYER & MOVES: STANCE HAND RELAX (santa.strelax, a reload); a row's stanceRelax: false keeps its own.
const STRELAX = { on: (() => { try { return localStorage.getItem('santa.strelax') !== '0'; } catch (e) { return true; } })(), re: /^(calm|idle\d?|p_idle|walk\w*|run_\w+|legs_\w+)$/ };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'STANCE HAND RELAX ' + (STRELAX.on ? 'ON (off hand relaxed on idle / walk / run)' : 'OFF (the clips\' fingers)') + ' (reload)'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); STRELAX.on = !STRELAX.on; try { localStorage.setItem('santa.strelax', STRELAX.on ? '1' : '0'); } catch (er) {} lb(); }); try { perfRow('PLAYER & MOVES', b); } catch (e) {} }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'ARM SPREAD CAP ' + (ARMAUTO.cap < 90 ? ARMAUTO.cap + ' deg (arms never flared past it)' : 'OFF (up to 45)') + ' (reload)'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARMAUTO.cap = ARMAUTO.cap < 90 ? 90 : 30; try { localStorage.setItem('santa.aacap', ARMAUTO.cap < 90 ? '1' : '0'); } catch (er) {} lb(); }); try { perfRow('PLAYER & MOVES', b); } catch (e) {} }, 0);
const DRELAX = { curl: [25, 35, 25], wrist: .5, open: [8, 12, 8], openWrist: .35 };
function danceRelax(rec, c, sides, curl = DRELAX.curl, wristK = DRELAX.wrist) { const sc = rec.scene, keep = rec.restLocal.map(([b]) => [b.quaternion.clone(), b.position.clone()]);
  for (const [b, q, p] of rec.restLocal) { b.quaternion.copy(q); b.position.copy(p); } sc.updateMatrixWorld(true);
  try { const B = n => { let r = null; sc.traverse(o => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; }, W = o => o.getWorldPosition(new THREE.Vector3());
    for (const S of sides) { const hand = B(S + 'Hand'), i1 = B(S + 'HandIndex1'), p1 = B(S + 'HandPinky1'), th = B(S + 'HandThumb1'); if (!hand || !i1 || !p1 || !th) continue;
      const knuck = W(i1).sub(W(p1)).normalize(), thumb = W(th);
      for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) { let sgn = 0; for (let j = 1; j <= 3; j++) { const b = B(S + 'Hand' + f + j); if (!b) continue; const tr = c.tracks.find(t => t.name === b.name + '.quaternion'); if (!tr) continue;
        const wq = b.getWorldQuaternion(new THREE.Quaternion()), ax = knuck.clone().applyQuaternion(wq.clone().invert()).normalize(), ang = curl[j - 1] * Math.PI / 180;
        const tip = (b.children.find(o => o.isBone) || b), t0 = W(tip), pv = W(b), best = [1, -1].map(sg => { const q = new THREE.Quaternion().setFromAxisAngle(knuck, sg * ang); return [sg, t0.clone().sub(pv).applyQuaternion(q).add(pv).distanceTo(thumb)]; }).sort((x, y) => x[1] - y[1])[0][0]; if (!sgn) sgn = best;   /* the finger's first joint decides its curl way: the tip joint has no child to measure */
        const r = b.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(ax, sgn * ang)); for (let k = 0; k < tr.values.length; k += 4) r.toArray(tr.values, k); } }
      const ht = c.tracks.find(t => t.name === hand.name + '.quaternion'); if (ht) { const q = new THREE.Quaternion(); for (let k = 0; k < ht.values.length; k += 4) { q.fromArray(ht.values, k).slerp(hand.quaternion, wristK).toArray(ht.values, k); } } } }
  finally { rec.restLocal.forEach(([b], i) => { b.quaternion.copy(keep[i][0]); b.position.copy(keep[i][1]); }); sc.updateMatrixWorld(true); } }
// (CYANIDE ROBE) ARM SPREAD IN EVERY CLIP: def.armOut [left, right] (deg) -- a hero whose sleeves / cuffs are bulkier than the clips' owner clips her
// forearms into her belt; each upper arm is turned OUT as danceArms does (about the shoulder's rest forward axis), faded by how far the arm HANGS
// (full when it points down, none once it is level -- so an aim / a raised strike is not rolled). Applied once at load to the retargeted clips, in her rest.
// Measured per hero: forearm + hand vertices vs the torso surface, every frame of every clip (the CYANIDE ROBE build note).
function armSpread(sc, clips, deg, min) { sc.updateMatrixWorld(true); const qi = sc.getWorldQuaternion(new THREE.Quaternion()).invert();
  for (const [i, side] of [[0, 'Left'], [1, 'Right']]) { const th = (deg[i] || 0) * Math.PI / 180; if (!th) continue; let arm = null; sc.traverse(o => { if (!arm && o.isBone && new RegExp(side + 'Arm$').test(o.name)) arm = o; }); if (!arm || !arm.parent) continue;
    const fore = arm.children.find(c => c.isBone && /ForeArm$/.test(c.name)); if (!fore) continue;
    const restPw = qi.clone().multiply(arm.parent.getWorldQuaternion(new THREE.Quaternion())), dirL = fore.position.clone().normalize(); // the shoulder's rest (model space); the upper arm's own axis
    const ax = new THREE.Vector3(0, 0, 1).applyQuaternion(restPw.clone().invert()).normalize(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), d = new THREE.Vector3();
    const sg = Math.sign(dirL.clone().applyQuaternion(arm.quaternion).applyQuaternion(restPw).x) || (side === 'Left' ? 1 : -1); /* (906) 'out' = the side her REST arm points to (PINK's rig faces the other way round: the fixed sign read her arms as already out) */
    for (const c of clips) { const tr = c.tracks.find(t => t.name === arm.name + '.quaternion'); if (!tr) continue;
      for (let j = 0; j < tr.values.length; j += 4) { q.fromArray(tr.values, j); d.copy(dirL).applyQuaternion(q).applyQuaternion(restPw); const k = Math.max(0, Math.min(1, (-d.y - .15) / .55)); if (k <= 0) continue;
        const a = min ? Math.max(0, th - Math.atan2(sg * d.x, -d.y)) : th; if (a <= 0) continue; /* (min: NEW HERO) only the part of the turn the arm does not already have: an arm already out by th is left alone */
        r.setFromAxisAngle(ax, (side === 'Left' ? 1 : -1) * a * k * k * (3 - 2 * k)); q.premultiply(r).normalize().toArray(tr.values, j); } } } }
// ARMS HANG FREE, BY DEFAULT (his, on PINK 903: "her arms stick out like a jacket that's too small" -- GRIM's 864 again): every hero wearing borrowed
// clips gets its arm spread MEASURED at load instead of a hand-set armOut. On the calm / idle / walk / run clips (ARMAUTO.clips, a few frames each) the
// forearm + hand vertices are tested against the torso (Hips / Spine*) surface -- signed: along the torso vertex's outward direction off the hips -> neck
// line, < 0 = inside -- for spreads 0, 3, 6 .. ARMAUTO.max deg with armMin (only what an arm lacks is added, an arm already out keeps its pose); each side
// takes the least spread that clears by ARMAUTO.clear (none clears: the one that comes closest). A row's own armOut still wins (the robe's measured
// cuffs); armMin: false turns the old always-add spread back on. rec.armAuto: [left, right] deg + the clearance (cm) at them (the perf LOOK readout).
const ARMAUTO = { cap: (() => { try { return localStorage.getItem('santa.aacap') === '0' ? 90 : 30; } catch (e) { return 30; } })(), clips: ['calm', 'idle', 'walk', 'run_f'], frames: 4, clear: .004, tie: .002, step: 3, max: 45, nA: 160, nT: 500, pct: .03 }; // pct: the arm's worst few % ignored (a strap / cuff tip hanging off the sleeve must not push the whole arm out)
function armAuto(sc, clips) { const test = clips.filter(c => ARMAUTO.clips.includes(c.name)); let sk = null; sc.traverse(o => { if (o.isSkinnedMesh && (!sk || o.geometry.attributes.position.count > sk.geometry.attributes.position.count)) sk = o; });
  if (!sk || !test.length) return null; sc.updateMatrixWorld(true);
  const bones = sk.skeleton.bones, SI = sk.geometry.attributes.skinIndex, SW = sk.geometry.attributes.skinWeight, n = SI.count, A = { Left: [], Right: [] }, T = [];
  for (let i = 0; i < n; i++) { let b = -1, w = 0; for (let j = 0; j < 4; j++) { const x = SW.getComponent(i, j); if (x > w) { w = x; b = SI.getComponent(i, j); } } const nm = bones[b] ? bones[b].name : '';
    let chainW = false; for (let j = 0; j < 4; j++) if (SW.getComponent(i, j) > .05 && bones[SI.getComponent(i, j)] && !/mixamorig/.test(bones[SI.getComponent(i, j)].name)) chainW = true; /* (PINK II) skin on a cloth / cloak / sash chain is not torso */
    const m = /(Left|Right)(ForeArm|Hand)$/.exec(nm); if (m) A[m[1]].push(i); else if (!chainW && /(Hips|Spine\d?)$/.test(nm)) T.push(i); }
  const sub = (a, k) => a.length <= k ? a : Array.from({ length: k }, (_, i) => a[Math.floor(i * a.length / k)]); A.Left = sub(A.Left, ARMAUTO.nA); A.Right = sub(A.Right, ARMAUTO.nA); const Ts = sub(T, ARMAUTO.nT); if (!Ts.length || !A.Left.length) return null;
  const fb = re => bones.find(b => re.test(b.name)), hips = fb(/Hips$/), neck = fb(/Neck$/) || fb(/Spine2$/); if (!hips || !neck) return null;
  const keep = []; sc.traverse(o => { if (o.isBone) keep.push([o, o.quaternion.clone(), o.position.clone()]); }); const rest = () => { for (const [b, q, p] of keep) { b.quaternion.copy(q); b.position.copy(p); } sc.updateMatrixWorld(true); };
  const mx = new THREE.AnimationMixer(sc), v = new THREE.Vector3(), a0 = new THREE.Vector3(), a1 = new THREE.Vector3(), ab = new THREE.Vector3(), cp = new THREE.Vector3();
  const worst = th => { rest(); const cl = test.map(c => { const k = c.clone(); k.tracks = k.tracks.filter(t => /(Arm|ForeArm|Hand|Hips|Spine\d?|Neck|Shoulder)\.(quaternion|position)$/.test(t.name)); return k; }); if (th) armSpread(sc, cl, [th, th], true);
    const W = { Left: 1e9, Right: 1e9 };
    for (const c of cl) { mx.stopAllAction(); const ac = mx.clipAction(c); ac.reset().play();
      for (let f = 0; f < ARMAUTO.frames; f++) { mx.setTime(c.duration * f / ARMAUTO.frames); sc.updateMatrixWorld(true); sk.skeleton.update(); hips.getWorldPosition(a0); neck.getWorldPosition(a1); ab.subVectors(a1, a0);
        const TP = Ts.map(i => { const t = sk.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(sk.matrixWorld); const u = Math.max(0, Math.min(1, cp.subVectors(t, a0).dot(ab) / ab.lengthSq())); const o = t.clone().sub(cp.copy(a0).addScaledVector(ab, u)).normalize(); return [t, o]; });
        for (const side of ['Left', 'Right']) { const S = []; for (const i of A[side]) { sk.getVertexPosition(i, v).applyMatrix4(sk.matrixWorld); let best = null, bd = 1e9; for (const tp of TP) { const d = v.distanceToSquared(tp[0]); if (d < bd) { bd = d; best = tp; } }
          S.push(cp.subVectors(v, best[0]).dot(best[1])); } S.sort((x, y) => x - y); const s = S[Math.floor(S.length * ARMAUTO.pct)]; if (s < W[side]) W[side] = s; } }
      mx.uncacheClip(c); }
    return W; };
  const out = [null, null], cm = [0, 0], tab = [[], []];
  try { for (let th = 0; th <= ARMAUTO.max && (out[0] === null || out[1] === null); th += ARMAUTO.step) { const W = worst(th);
      [W.Left, W.Right].forEach((w, k) => { if (out[k] !== null) return; tab[k].push([th, w]); if (w >= ARMAUTO.clear) { out[k] = th; cm[k] = w; } }); } }
  finally { mx.stopAllAction(); mx.uncacheRoot(sc); rest(); }
  // (RELIC) none clears: the SMALLEST spread that comes within ARMAUTO.tie (2 mm) of the closest one (PINK II's left arm keeps its 33 deg: 30 is 2.6 mm worse). 'The closest' alone took 45 deg for his right arm for a
  // 0.0 -> 0.05 cm gain (a graze no spread fixes: a run frame armMin leaves alone), throwing the arm out in every clip
  for (const k of [0, 1]) if (out[k] === null) { const best = Math.max(...tab[k].map(x => x[1])), pick = tab[k].find(x => x[1] >= best - ARMAUTO.tie) || tab[k][0]; out[k] = pick[0]; cm[k] = pick[1]; }
  return { deg: out, cm: cm.map(x => +(x * 100).toFixed(2)), tab: tab.map(t => t.map(([th, w]) => [th, +(w * 100).toFixed(2)])) }; }
// FEET ON THE FLOOR: the hips path is scaled by the hips' rest height, but a rig whose legs / feet rest differently (every heroine: measured 1.0 - 3.8 cm
// up, the whole take; ROBOTHEAD 0) floats. Sampled once at load on her own rig: the mean lowest-foot height over the take vs her rest, taken off the hips track
function danceGround(rec, c) { const hp = c.tracks.find(t => /Hips\.position$/.test(t.name)); if (!hp) return; const sc = rec.scene, find = re => { let r = null; sc.traverse(o => { if (!r && o.isBone && re.test(o.name)) r = o; }); return r; };
  const hips = find(/Hips$/), feet = [/LeftToeBase$/, /RightToeBase$/, /LeftFoot$/, /RightFoot$/].map(find).filter(Boolean); if (!hips || !feet.length || !hips.parent) return;
  const keep = rec.restLocal.map(([b]) => [b.quaternion.clone(), b.position.clone()]), back = () => { rec.restLocal.forEach(([b], i) => { b.quaternion.copy(keep[i][0]); b.position.copy(keep[i][1]); }); sc.updateMatrixWorld(true); };
  const v = new THREE.Vector3(), low = () => { sc.updateMatrixWorld(true); return Math.min(...feet.map(f => f.getWorldPosition(v).y)); };
  for (const [b, q, p] of rec.restLocal) { b.quaternion.copy(q); b.position.copy(p); } const rest = low();
  const mx = new THREE.AnimationMixer(sc), a = mx.clipAction(c); a.play(); let sum = 0, n = 0;
  for (let t = 0; t < c.duration; t += c.duration / 48) { mx.setTime(t); sum += low() - rest; n++; }
  a.stop(); mx.uncacheRoot(sc); back(); const dy = sum / n; rec.danceDy = +dy.toFixed(4); if (Math.abs(dy) < .002) return;
  const m = hips.parent.matrixWorld.clone().invert(), o = new THREE.Vector3(0, 0, 0).applyMatrix4(hips.parent.matrixWorld), d = o.clone().add(new THREE.Vector3(0, -dy, 0)).applyMatrix4(m).sub(o.clone().applyMatrix4(m));
  for (let i = 0; i < hp.values.length; i += 3) { hp.values[i] += d.x; hp.values[i + 1] += d.y; hp.values[i + 2] += d.z; } }
/* (Colin on 1647, HAVOC's groove: "she looks UP too much ... showing a big portion of her neck") HEAD LEVEL. Measured on her: the head pitched up to 41 deg
   (mean 23) over her rest. DANCES[k].headUp (groove .35): at every key of the take (after CALM DANCES) the head's facing is measured against her REST facing
   (model forward), and only its UPWARD pitch is scaled to headUp -- turned down about her own sideways axis, 40 % on the neck, 60 % on the head; a pitch
   down is left as it is, so the beat's nod stays. Every hero on that take. Perf PLAYER & MOVES: DANCE HEAD LEVEL ON / OFF (santa.dhead).
   (Most of her look-up was not the take: every hero's def.titleLift 30 -- the title idle's head lift -- was still applied over the per-hero select dances,
   which 08's title head pass did not count as a dance. Measured on HAVOC: the take's head 8 deg DOWN after the mixer, 19-20 up on screen. Same switch.) */
const DHEAD = { on: (() => { try { return localStorage.getItem('santa.dhead') !== '0'; } catch (e) { return true; } })() };
function danceHeadLevel(rec, c, k) { const sc = rec.scene; let head = null, neck = null; sc.traverse(o => { if (o.isBone) { if (!head && /Head$/.test(o.name)) head = o; if (!neck && /Neck$/.test(o.name)) neck = o; } }); if (!head || !neck || !rec.restLocal) return;
  const th = c.tracks.find(t => t.name === head.name + '.quaternion'), tn = c.tracks.find(t => t.name === neck.name + '.quaternion'); if (!th || !tn || th.times.length !== tn.times.length) return;
  const keep = rec.restLocal.map(([b]) => [b.quaternion.clone(), b.position.clone()]); for (const [b, q, p] of rec.restLocal) { b.quaternion.copy(q); b.position.copy(p); } sc.updateMatrixWorld(true);
  const mq = sc.getWorldQuaternion(new THREE.Quaternion()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(mq), fL = new THREE.Vector3(0, 0, 1).applyQuaternion(mq).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()).invert());
  const dbg = rec.headLvl = { n: 0, b: 0, a: 0, keys: th.times.length }; const mx = new THREE.AnimationMixer(sc), a = mx.clipAction(c); a.play(); const H = new Float32Array(th.values), N = new Float32Array(tn.values), f = new THREE.Vector3(), r = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), pw = new THREE.Quaternion();
  const turn = (b, ang) => { b.getWorldQuaternion(w); b.parent.getWorldQuaternion(pw); b.quaternion.copy(pw.invert().multiply(q.setFromAxisAngle(r, ang).multiply(w))); b.updateMatrixWorld(true); };
  try { for (let i = 0; i < th.times.length; i++) { mx.setTime(th.times[i]); sc.updateMatrixWorld(true); f.copy(fL).applyQuaternion(head.getWorldQuaternion(w)); const pitch = Math.asin(clamp(f.dot(up), -1, 1)); if (pitch <= 0) continue;
      r.crossVectors(f, up); if (r.lengthSq() < 1e-8) continue; r.normalize(); const d = pitch * (k - 1); turn(neck, d * .4); turn(head, d * .6); neck.quaternion.toArray(N, i * 4); head.quaternion.toArray(H, i * 4);
      f.copy(fL).applyQuaternion(head.getWorldQuaternion(w)); dbg.n++; dbg.b = Math.max(dbg.b, pitch * 57.3); dbg.a = Math.max(dbg.a, Math.asin(clamp(f.dot(up), -1, 1)) * 57.3); } }
  finally { a.stop(); mx.uncacheRoot(sc); rec.restLocal.forEach(([b], i) => { b.quaternion.copy(keep[i][0]); b.position.copy(keep[i][1]); }); sc.updateMatrixWorld(true); }
  th.values.set(H); tn.values.set(N); }
function danceAttach(rec) { danceSrc().then(D => { if (!D || !rec.restLocal || rec.act.dance) return; danceActBuild(rec, D, 'dance', true); }); }
/* the same retarget + arm / hand / ground passes for any dance, as act[name] (lo / up halves); main: the title dance's own rec.danceRaw */
/* (Colin on 1769, CYAN on the select screen: 'there's a part of the dance where she puts her arm from in front of her body to the back of her hip ... the gun goes through
   her body ... rotating that arm up so the gun arm is holding the gun up in the air for the dance might prevent that') SELECT GUN ARM: UP. Baked into the select dance
   (groove act: groove or dance_01): at every key the gun arm is re-aimed in her CHEST's frame (spine2, so it rides the dance's torso sway): the upper arm up + out +
   a little forward (GUNUP.arm), the forearm up from a bent elbow (GUNUP.fore), the hand turned so the barrel points up (GUNUP.bar) -- 'gun in the air'; the rest of her
   body keeps the clip. The baked gun clear (DGUN) still checks it after. Perf SELECT GUN ARM: UP (default) / CLIP (santa.gunup). */
const GUNUP = { on: (() => { try { return localStorage.getItem('santa.gunup') !== 'CLIP'; } catch (e) { return true; } })(), pose: (() => { try { return localStorage.getItem('santa.gunpose') || 'UP'; } catch (e) { return 'UP'; } })(),
  /* (Colin on 1772: 'too much up in the air ... the UPPER ARM sits about 45 deg slightly DOWN and out from the shoulder; the FOREARM points up at a natural angle -- 007's classic gun-up')
     UP = that; HIGH = 1772's tall arm. Directions in model space at rest (x = out on her gun side, y = up, z = forward) */
  P: { UP: { arm: [.78, -.48, .42], fore: [.22, .9, .38], bar: [.16, .95, .26] },   /* (1788: 1787's forearm leaned IN: the gun beside her face, -11 cm into the head ball on most heroes; now a touch outward + forward) */ HIGH: { arm: [.62, .55, .3], fore: [-.12, .97, .18], bar: [.12, .96, .22] } } };
/* (1787, Colin: 'they turn their shoulder and the whole arm rotates to an unnatural rotation') the pose is SOLVED ONCE, on her REST pose, in her CHEST's frame -- the upper arm,
   forearm and hand turned from rest onto the pose's directions (the smallest turn from rest: a natural roll, no per-key re-aim from the clip's arm, which flipped the twist) --
   so the forearm + hand are constant locals and the upper arm is constant relative to the chest; each key only carries it through the clip's own shoulder (clavicle) bone */
function danceGunUp(rec, c) { const sc = rec.scene, side = (typeof TGA !== 'undefined' && TGA.side) || 'Right', sd = side === 'Right' ? -1 : 1, find = re => { let r = null; sc.traverse(o => { if (!r && o.isBone && re.test(o.name)) r = o; }); return r; };
  const arm = find(new RegExp(side + 'Arm$')), fore = find(new RegExp(side + 'ForeArm$')), hand = find(new RegExp(side + 'Hand$')), chest = find(/Spine2$/) || find(/Spine1$/); if (!arm || !fore || !hand || !chest || !arm.parent || !rec.restLocal) return;
  const tA = c.tracks.find(t => t.name === arm.name + '.quaternion'), tF = c.tracks.find(t => t.name === fore.name + '.quaternion'), tH = c.tracks.find(t => t.name === hand.name + '.quaternion'); if (!tA || !tF || !tH || tA.times.length !== tF.times.length || tA.times.length !== tH.times.length) return;
  const PZ = GUNUP.P[GUNUP.pose] || GUNUP.P.UP;
  /* the barrel in the hand's own frame (the gun as seated now; else none) */
  let barL = null; try { if (typeof gripBarrel === 'function' && model === sc) { const v = gripBarrel(side, new THREE.Vector3()); if (v && v.lengthSq() > 1e-6) { hand.updateMatrixWorld(true); barL = v.normalize().applyQuaternion(hand.getWorldQuaternion(new THREE.Quaternion()).invert()); } } } catch (e) {}
  const keep = rec.restLocal.map(([b]) => [b.quaternion.clone(), b.position.clone()]), back = () => { rec.restLocal.forEach(([b], i) => { b.quaternion.copy(keep[i][0]); b.position.copy(keep[i][1]); }); sc.updateMatrixWorld(true); };
  const A = new THREE.Vector3(), B = new THREE.Vector3(), w = new THREE.Quaternion(), pw = new THREE.Quaternion(), mq = new THREE.Quaternion();
  const aim = (b, child, to) => { b.getWorldPosition(A); child.getWorldPosition(B); const cur = B.sub(A).normalize(); b.getWorldQuaternion(w); b.parent.getWorldQuaternion(pw); b.quaternion.copy(pw.invert().multiply(new THREE.Quaternion().setFromUnitVectors(cur, to).multiply(w))); b.updateMatrixWorld(true); };
  let armInChest, foreL, handL; const handRest = rec.restLocal.find(([b]) => b === hand);
  try { for (const [b, q, p] of rec.restLocal) { b.quaternion.copy(q); b.position.copy(p); } sc.updateMatrixWorld(true); sc.getWorldQuaternion(mq); const dir = v => new THREE.Vector3(sd * v[0], v[1], v[2]).normalize().applyQuaternion(mq);
    aim(arm, fore, dir(PZ.arm)); aim(fore, hand, dir(PZ.fore)); if (barL) { hand.getWorldQuaternion(w); const bw = barL.clone().applyQuaternion(w); hand.parent.getWorldQuaternion(pw); hand.quaternion.copy(pw.invert().multiply(new THREE.Quaternion().setFromUnitVectors(bw, dir(PZ.bar)).multiply(w))); hand.updateMatrixWorld(true); }
    armInChest = chest.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(arm.getWorldQuaternion(new THREE.Quaternion())); foreL = fore.quaternion.clone(); handL = hand.quaternion.clone(); }
  finally { back(); }
  const mx = new THREE.AnimationMixer(sc), act = mx.clipAction(c); act.play(); const cw = new THREE.Quaternion(), q = new THREE.Quaternion(), prev = new THREE.Quaternion(); let n = 0, maxStep = 0;
  try { const T = tA.times; for (let i = 0; i < T.length; i++) { mx.setTime(T[i]); sc.updateMatrixWorld(true); chest.getWorldQuaternion(cw); arm.parent.getWorldQuaternion(pw);
      q.copy(pw.invert().multiply(cw.multiply(armInChest))); if (i && q.dot(prev) < 0) { q.x = -q.x; q.y = -q.y; q.z = -q.z; q.w = -q.w; } /* the same hemisphere as the last key: no sign flip for the interpolation */
      if (i) maxStep = Math.max(maxStep, 2 * Math.acos(Math.min(1, Math.abs(q.dot(prev)))) * 57.3); prev.copy(q);
      q.toArray(tA.values, i * 4); foreL.toArray(tF.values, i * 4); handL.toArray(tH.values, i * 4); n++; } }
  finally { act.stop(); mx.uncacheRoot(sc); back(); }
  rec.gunUp = { keys: n, barrel: !!barL, pose: GUNUP.pose, maxStepDeg: +maxStep.toFixed(2) }; }
/* (Colin, Dec 12: "at one moment her RIGHT (gun) arm passes into her body") DANCE GUN CLEAR, BAKED: at every key of the select dance (every 2nd, then filled)
   her gun arm's forearm + hand skin and the gun's mesh (seated in that hand as it is drawn) are measured against her own body skin (hips / spine / legs / skirt:
   the nearest vertex's skinned normal -- negative = inside); where it comes within DGUN.margin the upper arm turns OUT (about the shoulder's rest forward, as
   danceArms) and FORWARD (about its side) by the smallest sum (4-deg steps, each up to DGUN.max) that clears; the per-key angles are then widened (DGUN.hold s each side) and smoothed (DGUN.blur s, twice), so
   the arm eases out round the moment and back -- baked into the clip: no per-frame search, no twitch (the 1671 runtime pass's fault). rec.gunClr: min before /
   after (cm), the max angle. Perf SELECT DANCE GUN CLEAR (santa.dgun). */
const DGUN = { on: (() => { try { return localStorage.getItem('santa.dgun3') !== '0'; } catch (e) { return true; } })(), /* (1749 OFF: its nearest-vertex test read false 'insides'; 1750 ON again with the capsule measure + the forward swing: a new key) */ margin: .015, max: 40, step: 4, hold: .25, blur: .15, nBody: 900, nArm: 160, nGun: 48 };
function danceGunBake(rec, c) { const sc = rec.scene, side = (typeof TGA !== 'undefined' && TGA.side) || 'Right', find = re => { let r = null; sc.traverse(o => { if (!r && o.isBone && re.test(o.name)) r = o; }); return r; };
  const arm = find(new RegExp(side + 'Arm$')), hand = find(new RegExp(side + 'Hand$')); if (!arm || !hand || !arm.parent) return; const tr = c.tracks.find(t => t.name === arm.name + '.quaternion'); if (!tr) return;
  /* (1750) her body as CAPSULES (the nearest-vertex normal test read false 'insides' on armour + cloth): the torso (hips -> spine2) and the other side's thigh (up leg -> knee), each
     radius the 55th percentile of its own skin's distance to its axis (measured on her first sampled key) -- the gun / forearm / hand points' clearance = distance to
     the axis - radius */
  const hips = find(/Hips$/), sp2 = find(/Spine2$/) || find(/Spine1$/), lu = find(/LeftUpLeg$/), ll = find(/LeftLeg$/), ru = find(/RightUpLeg$/), rl = find(/RightLeg$/); if (!hips || !sp2 || !lu || !ll || !ru || !rl) return;
  const CAP = [[hips, sp2, /(Hips|Spine\d?)$/], side === 'Right' ? [lu, ll, /LeftUpLeg$/] : [ru, rl, /RightUpLeg$/]];   /* the torso + the OTHER thigh: 'into her body' = across her (her gun hand hangs beside its own thigh's armour by design) */
  const sms = []; sc.traverse(o => { if (o.isSkinnedMesh && o.geometry.attributes.skinIndex) sms.push(o); }); if (!sms.length) return;
  const armRe = new RegExp(side + '(ForeArm|Hand)'), armP = [], capV = CAP.map(() => []);
  for (const o of sms) { const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 6000));
    for (let i = 0; i < n; i += st) { let wb = 0, ib = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > wb) { wb = w; ib = si.getComponent(i, k); } } const b = o.skeleton.bones[ib], nm = b ? b.name : ''; if (!b) continue;
      if (armRe.test(nm)) armP.push([o, i]); else CAP.forEach((C, k) => { if (C[2].test(nm) && b.name.includes('mixamorig')) capV[k].push([o, i]); }); } }
  const sub = (a, k) => a.length <= k ? a : a.filter((_, i) => i % Math.ceil(a.length / k) === 0), A = sub(armP, DGUN.nArm); if (!A.length || capV.some(x => !x.length)) return;
  let gunL = null, gunRel = null; if (typeof TGA !== 'undefined' && TGA.gun && TGA.gun.visible && model === sc) { const g = TGA.gun; g.updateMatrixWorld(true); hand.updateMatrixWorld(true); gunRel = hand.matrixWorld.clone().invert().multiply(g.matrixWorld); const gi = g.matrixWorld.clone().invert(), L = [];
    g.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.position) { const P = o.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 30)); for (let i = 0; i < P.count; i += st) L.push(new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(gi)); } }); gunL = sub(L, DGUN.nGun); }
  const keep = rec.restLocal.map(([b]) => [b.quaternion.clone(), b.position.clone()]), back = () => { rec.restLocal.forEach(([b], i) => { b.quaternion.copy(keep[i][0]); b.position.copy(keep[i][1]); }); sc.updateMatrixWorld(true); };
  sc.updateMatrixWorld(true); const qi = sc.getWorldQuaternion(new THREE.Quaternion()).invert(), pw = qi.clone().multiply(arm.parent.getWorldQuaternion(new THREE.Quaternion())), restPw = rec.restMQ && rec.restMQ.get(arm.parent.name) || pw;
  const ax = new THREE.Vector3(0, 0, 1).applyQuaternion(restPw.clone().invert()).normalize(), axF = new THREE.Vector3(1, 0, 0).applyQuaternion(restPw.clone().invert()).normalize(), rF = new THREE.Quaternion(), sg = side === 'Left' ? 1 : -1, r = new THREE.Quaternion(), q = new THREE.Quaternion(), M2 = new THREE.Matrix4(), a0 = new THREE.Vector3(), a1 = new THREE.Vector3(), d = new THREE.Vector3();
  const segD = (p, A0, A1) => { d.subVectors(A1, A0); const u = Math.max(0, Math.min(1, a0.subVectors(p, A0).dot(d) / Math.max(1e-8, d.lengthSq()))); return p.distanceTo(a1.copy(A0).addScaledVector(d, u)); };
  const mx = new THREE.AnimationMixer(sc), act = mx.clipAction(c); act.play(); const T = tr.times, V = tr.values, nK = T.length; let R = null;
  const caps = () => CAP.map(([b0, b1]) => [b0.getWorldPosition(new THREE.Vector3()), b1.getWorldPosition(new THREE.Vector3())]);
  const clr = C => { for (const o of sms) o.skeleton.update(); const pts = A.map(([o, i]) => o.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(o.matrixWorld)); if (gunL) { const G = M2.multiplyMatrices(hand.matrixWorld, gunRel); for (const p of gunL) pts.push(p.clone().applyMatrix4(G)); }
    let worst = 1e9, wi = -1, wk = -1; pts.forEach((p, pi) => { for (let k = 0; k < C.length; k++) { const s = segD(p, C[k][0], C[k][1]) - R[k]; if (s < worst) { worst = s; wi = pi; wk = k; } } }); clr.w = { kind: wi < A.length ? 'arm' : 'gun', cap: wk, s: +(worst * 100).toFixed(1) }; return worst; };
  const turn = (i, th, fl = 0) => { q.fromArray(V, i * 4); r.setFromAxisAngle(ax, sg * th * Math.PI / 180); rF.setFromAxisAngle(axF, -fl * Math.PI / 180); arm.quaternion.copy(q.premultiply(r).premultiply(rF)); arm.updateMatrixWorld(true); };   /* out (about her forward) + FORWARD (about her side: a forearm folded across her carries the gun off her chest) */
  const deg = new Float32Array(nK), degF = new Float32Array(nK); let before = 1e9, after = 1e9; const S = [];
  try { for (let i = 0; i < nK; i += 2) { mx.setTime(T[i]); sc.updateMatrixWorld(true); const C = caps();
      if (!R) { for (const o of sms) o.skeleton.update(); R = capV.map((L, k) => { const ds = sub(L, 400).map(([o, j]) => segD(o.getVertexPosition(j, new THREE.Vector3()).applyMatrix4(o.matrixWorld), C[k][0], C[k][1])).sort((x, y) => x - y); return ds[Math.floor(ds.length * .55)]; }); }
      turn(i, 0); const c0 = clr(C); if (c0 < before) rec.gunClrW = Object.assign({ t: +T[i].toFixed(2) }, clr.w); before = Math.min(before, c0);
      let bA = 0, bF = 0; if (c0 < DGUN.margin) { let best = c0, bs = 1e9; for (let sum = DGUN.step; sum <= 2 * DGUN.max && bs > 1e8; sum += DGUN.step) for (let fa = 0; fa <= Math.min(sum, DGUN.max); fa += DGUN.step) { const aa = sum - fa; if (aa > DGUN.max) continue; turn(i, aa, fa); const cc = clr(C); if (cc >= DGUN.margin) { bs = sum; bA = aa; bF = fa; break; } if (cc > best) { best = cc; bA = aa; bF = fa; } } }   /* the smallest out + forward that clears (else the best it found) */
      deg[i] = bA; degF[i] = bF; S.push([i, C]); }
    for (let i = 1; i < nK; i += 2) { deg[i] = (deg[i - 1] + deg[(i + 1) % nK]) / 2; degF[i] = (degF[i - 1] + degF[(i + 1) % nK]) / 2; }
    if (deg.some(x => x > 0) || degF.some(x => x > 0)) { const dt = (T[nK - 1] - T[0]) / Math.max(1, nK - 1) || 1 / 30, h = Math.round(DGUN.hold / dt), bl = Math.round(DGUN.blur / dt), w = (i, n) => ((i % n) + n) % n;
      const smooth = src => { let d1 = new Float32Array(nK); for (let i = 0; i < nK; i++) { let m = 0; for (let k = -h; k <= h; k++) m = Math.max(m, src[w(i + k, nK)]); d1[i] = m; }
        for (let pass = 0; pass < 2; pass++) { const d2 = new Float32Array(nK); for (let i = 0; i < nK; i++) { let sm = 0; for (let k = -bl; k <= bl; k++) sm += d1[w(i + k, nK)]; d2[i] = sm / (2 * bl + 1); } d1 = d2; } return d1; };
      const dA = smooth(deg), dF = smooth(degF); for (let i = 0; i < nK; i++) { q.fromArray(V, i * 4); r.setFromAxisAngle(ax, sg * dA[i] * Math.PI / 180); rF.setFromAxisAngle(axF, -dF[i] * Math.PI / 180); q.premultiply(r).premultiply(rF).normalize().toArray(V, i * 4); deg[i] = dA[i]; degF[i] = dF[i]; } }
    const worstT = [], head = find(/Head$/); let headMin = 1e9; for (const [i, C] of S) { mx.setTime(T[i]); sc.updateMatrixWorld(true); arm.quaternion.fromArray(V, i * 4); arm.updateMatrixWorld(true); const cc = clr(C); if (cc < after) after = cc; if (cc < .005) worstT.push(+T[i].toFixed(2));
      if (head && gunL) { const hp = head.getWorldPosition(new THREE.Vector3()).addScaledVector(new THREE.Vector3(0, 1, 0), .08), G = M2.multiplyMatrices(hand.matrixWorld, gunRel); for (const p of gunL) headMin = Math.min(headMin, p.clone().applyMatrix4(G).distanceTo(hp) - .13); } } rec.gunClrFail = worstT.slice(0, 12); rec.gunHead = headMin < 1e8 ? +(headMin * 100).toFixed(1) : null; }   /* the head: a .13 m ball 8 cm over the head bone */
  finally { act.stop(); mx.uncacheRoot(sc); back(); }
  rec.gunClr = { side, gun: !!gunL, head: rec.gunHead, before: +(before * 100).toFixed(1), after: +(after * 100).toFixed(1), maxDeg: +Math.max(...deg).toFixed(1), maxFwd: +Math.max(...degF).toFixed(1), radii: R ? R.map(x => +(x * 100).toFixed(1)) : null }; }
function danceActBuild(rec, D, name, main) {
  const keep = rec.restLocal.map(([b]) => [b.quaternion.clone(), b.position.clone()]); for (const [b, q, p] of rec.restLocal) { b.quaternion.copy(q); b.position.copy(p); } // her REST for the retarget's rest map
  let c; try { c = retargetClips(D.rig, [D.clip], rec.scene, { lean: rec.def.leanFix || 0 })[0]; } finally { rec.restLocal.forEach(([b], i) => { b.quaternion.copy(keep[i][0]); b.position.copy(keep[i][1]); }); rec.scene.updateMatrixWorld(true); }
  c.tracks = c.tracks.filter(t => !!rec.scene.getObjectByName(t.name.slice(0, t.name.lastIndexOf('.'))));
  if (main) rec.danceRaw = c.clone(); if (name === 'groove' && D.clip.name !== DANCE.name) danceCalm(c, DAMT.k); if (D.headUp != null && DHEAD.on) danceHeadLevel(rec, c, D.headUp); /* (HAVOC) HEAD LEVEL: the take's upward head pitch scaled */ /* CALM DANCES: the select dance's swing scaled about its mean pose */ { const ex = (D.armOut || 0), da = rec.def.danceArm || [0, 0], deg = [da[0] + ex, da[1] + ex]; if (deg[0] || deg[1]) danceArms(rec, c, deg); } /* (MORE DANCES) + the take's own arm-out (DANCES[k].armOut: its hands ride closer to the hips than dance_01's; measured against each hero's own select IDLE, which already reads -2..-8 cm on the hip-gear heroes) */ if (rec.def.danceRelax !== false) danceRelax(rec, c, rec.def.danceRelax || ['Left']); /* (BUNNY; 1345: every hero) the free hand: relaxed fingers + a calm wrist */
  if (name === 'groove' && GUNUP.on) try { danceGunUp(rec, c); } catch (e) { console.warn('dance gun up', e); } /* (Colin on 1769: the gun arm held UP for the select dances) */
  if (name === 'groove' && DGUN.on) try { danceGunBake(rec, c); } catch (e) { console.warn('dance gun bake', e); } /* (Colin, Dec 12: HAVOC's gun arm into her body) */
  danceGround(rec, c);
  const half = (keepLo, tag) => { const h = c.clone(); h.name = c.name + '#' + name + tag; h.tracks = h.tracks.filter(t => keepLo(LOWER.test(t.name))); return h; };
  const pair = { lo: rec.mixer.clipAction(half(lo => lo, '|lo')), up: rec.mixer.clipAction(half(lo => !lo, '|up')) };
  for (const a of [pair.lo, pair.up]) { a.play(); a.setEffectiveWeight(0); a.timeScale = 0; }
  rec.act[name] = pair; rec.W[name] = { lo: 0, up: 0 }; (rec.full || (rec.full = {}))[name] = c;
  if (charId === rec.def.id && model === rec.scene) { act[name] = pair; W[name] = rec.W[name]; } return pair; }
/* on demand: act[name] from dance `key` (the select screen's own dance -> 'groove', the idle boogie -> 'happy'); re-built if the key changed */
function ensureDanceAct(rec, name, key) { if (!rec || !rec.restLocal || !rec.mixer) return; if (rec.act[name] && rec.danceKey && rec.danceKey[name] === key) return; rec.danceKey = rec.danceKey || {};
  if (rec.danceBusy && rec.danceBusy[name] === key) return; (rec.danceBusy = rec.danceBusy || {})[name] = key;
  danceSrc(key).then(D => { rec.danceBusy[name] = null; if (!D) return; if (rec.act[name]) { for (const a of [rec.act[name].lo, rec.act[name].up]) { a.stop(); rec.mixer.uncacheAction(a.getClip()); } }
    try { danceActBuild(rec, D, name, false); rec.danceKey[name] = key; } catch (e) { console.warn('dance act', name, key, e); } }); }
// his weapon joints for a rig that has none: the source hero's weapon_root_* (+ tips) copied onto the same hands -- the hands' rests match, so the
// local rotation is hers; the offset scales with the forearm length (and the hand bone's own world scale)
function weaponJoints(srcScene, tgtScene, cache) {
  srcScene.updateMatrixWorld(true); tgtScene.updateMatrixWorld(true);
  const find = (sc, re) => { let r = null; sc.traverse(o => { if (!r && re.test(o.name)) r = o; }); return r; };
  const len = (sc, s) => { const a = find(sc, new RegExp(s + 'ForeArm$')), h = find(sc, new RegExp(s + 'Hand$')); return a && h ? a.getWorldPosition(new THREE.Vector3()).distanceTo(h.getWorldPosition(new THREE.Vector3())) : 0; };
  for (const [side, w] of [['Right', 'weapon_root_right'], ['Left', 'weapon_root_left']]) {
    const sw = find(srcScene, new RegExp(w + '$')), sh = find(srcScene, new RegExp('mixamorig_?' + side + 'Hand$')), th = find(tgtScene, new RegExp('mixamorig_?' + side + 'Hand$'));
    if (!sw || !sh || !th) continue;
    // (CYANIDE ROBE) a rig that carries its OWN weapon joints (Auto-Rig Pro + arp_prep's convention): they are re-seated below with the same derived frame, so a
    // gun sits in her fist as on every borrowed hero (her own joint's roll was 180 deg off the clips' owner's)
    const own = find(tgtScene, new RegExp(w + '$')); if (own && own.parent !== th) continue;
    const k = (len(tgtScene, side) / Math.max(1e-6, len(srcScene, side))) * sh.getWorldScale(new THREE.Vector3()).x / th.getWorldScale(new THREE.Vector3()).x;
    const hs = 1 / th.getWorldScale(new THREE.Vector3()).x; // (build 639) the joint at WORLD scale 1, as hers: every gun is authored for a unit-scale joint -- under his 0.0178 armature it drew 1/56 size (his: 'no gun in game')
    // (build 647) on a rig whose hand RESTS differently (PEACHES: an A-pose), the retarget holds her hand at Ws * B (B = Rs^-1 * C * Rt, retargetClips' map):
    // the joint takes B^-1 * hers, so the gun keeps its place in HER hand's frame (identity for ROBOTHEAD)
    const Bi = cache && cache.map && cache.map.get(th.name) ? cache.map.get(th.name).B.clone().invert() : new THREE.Quaternion();
    const cp = (s, parent) => { const b = (parent === th ? own : parent.children.find(c => c.name === s.name)) || new THREE.Bone(); b.name = s.name; const top = parent === th; b.quaternion.copy(s.quaternion); b.position.copy(s.position); if (top) { b.quaternion.premultiply(Bi); b.position.applyQuaternion(Bi).multiplyScalar(k); b.scale.setScalar(hs); } else b.scale.setScalar(1); if (b.parent !== parent) parent.add(b);
      for (const c of s.children) if (c.isBone || /weapon/.test(c.name)) cp(c, b); return b; };
    cp(sw, th); }
}
// THE WEAPON ATTACH STANDARD (his: "standardize this so every gun and every character just drops in perfectly, no tweaking"; docs/WEAPON_JOINTS.md).
// HAND side, every hero, both hands, the same way: weapon_root_<side> sits on the axis of a cylinder held in the closed fist, through the middle of the
// fist; weapon_tip further along that axis. Computed from the hand + finger bones in the BIND pose (the skeleton's bind matrices): x = wrist -> middle
// knuckle (L its length), the palm normal n from x and the knuckle line (index -> pinky, either hand), the AXIS A from the index knuckle toward the pinky
// side of the palm heel (the pinky knuckle moved GUNMOUNT.heel * L back toward the wrist: a power grip runs diagonally), flattened into the palm plane;
// the root at the wrist + GUNMOUNT.along * L along x + GUNMOUNT.out * L off the palm. Joint frame: -Y = A (root -> tip), -X = the barrel's way = x made
// perpendicular to A (the roll rule), Z = X x Y; world scale 1. A gun's own two points (its handle root + tip, 09 GUNPTS) go onto that line (09 gunMountM).
// GUN MOUNT STANDARD (default) re-seats the joints on every hero (their own Auto-Rig Pro / file joints included; clips' weapon-joint tracks dropped);
// OLD keeps the per-hero joints as before. rec.wStd: the computed frames (both modes, for the measurement); rec.wOld: the joints as they were.
const GUNMOUNT = { mode: (() => { try { return localStorage.getItem('santa.gunmount') === 'OLD' ? 'OLD' : 'STANDARD'; } catch (e) { return 'STANDARD'; } })(), along: .5, out: .5, heel: .3, tip: .08 };
const gmStd = () => GUNMOUNT.mode === 'STANDARD';
function fistFrames(sc, diagDeg) { sc.updateMatrixWorld(true); const out = {};
  for (const side of ['Right', 'Left']) {
    const f = n => { const re = new RegExp('mixamorig_?' + side + n + '$'); let r = null; sc.traverse(o => { if (!r && o.isBone && re.test(o.name)) r = o; }); return r; };
    const H = f('Hand'), I = f('HandIndex1'), M = f('HandMiddle1') || I, P = f('HandPinky1') || f('HandRing1'); if (!H || !I || !P) continue;
    let sk = null; sc.traverse(o => { if (!sk && o.isSkinnedMesh && o.skeleton.bones.includes(H)) sk = o.skeleton; });
    const BW = b => { const i = sk ? sk.bones.indexOf(b) : -1; return i < 0 ? b.matrixWorld.clone() : sk.boneInverses[i].clone().invert(); };
    const hm = BW(H), p = b => new THREE.Vector3().setFromMatrixPosition(BW(b)), h = p(H), i1 = p(I), m1 = p(M), k1 = p(P);
    const L = m1.distanceTo(h), x = m1.clone().sub(h).normalize(), n = new THREE.Vector3().crossVectors(x, k1.clone().sub(i1)); if (side === 'Left') n.negate(); n.addScaledVector(x, -n.dot(x)).normalize();
    const A = k1.clone().addScaledVector(x, -GUNMOUNT.heel * L).sub(i1); A.addScaledVector(n, -A.dot(n)).normalize();
    if (diagDeg != null) { const c = k1.clone().sub(i1); c.addScaledVector(n, -c.dot(n)).addScaledVector(x, -c.dot(x)).normalize(); const d = diagDeg / 57.2958; A.copy(c).multiplyScalar(Math.cos(d)).addScaledVector(x, -Math.sin(d)).normalize(); } /* (lane B, Santa: def.fistDiag) the fist's diagonal SET, not read off his knuckles: his bind knuckle line is near square to the hand (1.9 deg; Mixamo's / CYANIDE's 27.9) and the gun lay along his hand -- the rifle tipped up ~26 deg in every clip */
    const F = x.clone().addScaledVector(A, -x.dot(A)).normalize(), root = h.clone().addScaledVector(x, GUNMOUNT.along * L).addScaledVector(n, GUNMOUNT.out * L);
    const X = F.clone().negate(), Y = A.clone().negate(), Z = new THREE.Vector3().crossVectors(X, Y), qW = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    const tp = new THREE.Vector3(), hq = new THREE.Quaternion(), hs = new THREE.Vector3(); hm.decompose(tp, hq, hs);
    out[side] = { hand: H, pos: root.applyMatrix4(hm.clone().invert()), q: hq.invert().multiply(qW), L: +L.toFixed(4), diag: +(Math.acos(Math.min(1, Math.abs(A.dot(new THREE.Vector3().crossVectors(n, x).normalize())))) * 57.3).toFixed(1) }; }
  return out; }
function wjStd(rec) { const sc = rec.scene, FF = fistFrames(sc, rec.def && rec.def.fistDiag); rec.wStd = FF; rec.wOld = {};
  for (const [side, nm] of [['Right', 'weapon_root_right'], ['Left', 'weapon_root_left']]) { const S = FF[side]; if (!S) continue;
    let b = S.hand.children.find(c => c.name.endsWith(nm)); if (b) rec.wOld[side] = new THREE.Matrix4().compose(b.position, b.quaternion, b.scale);
    if (!gmStd()) continue;
    if (!b) { b = new THREE.Bone(); b.name = nm; S.hand.add(b); }
    b.position.copy(S.pos); b.quaternion.copy(S.q); b.scale.setScalar(1 / S.hand.getWorldScale(new THREE.Vector3()).x);
    const tips = b.children.filter(c => /weapon_tip/.test(c.name)); if (!tips.length) { const t = new THREE.Bone(); t.name = side === 'Right' ? 'weapon_tip_2' : 'weapon_tip'; b.add(t); tips.push(t); }
    for (const t of tips) { t.position.set(0, -GUNMOUNT.tip, 0); t.quaternion.identity(); t.scale.setScalar(1); } }
  sc.updateMatrixWorld(true); }
// the melee mounts (pickaxe / katana on the right joint, the saber on the left) were authored on the OLD joints: under a re-seated joint they ride this
// correction (old joint frame -> new), so a sword sits exactly as before
function wjOld2New(rec, side, bone) { const o = rec.wOld && rec.wOld[side]; if (!gmStd() || !o || !bone) return null; return new THREE.Matrix4().compose(bone.position, bone.quaternion, bone.scale).invert().multiply(o); }
// (build 662) ROACH's back TUBES, RIGID: every vertex of the primitive drawn with material `matName` is re-bound to Spine2 alone (weight 1) and takes the
// body's own material (one Tripo texture -- the white was only his marker). TUBES.mode: RIGID | HIDDEN (perf panel ROACH TUBES); LIVE (a chain pinned at both
// ends) is the next pass
const TUBES = { mode: (() => { try { const v = localStorage.getItem('santa.tubes2'); return v === 'RIGID' || v === 'HIDDEN' ? v : 'LIVE'; } catch (e) { return 'LIVE'; } })(), meshes: [], n: 10, slack: .03, damp: 2.2, grav: 9.8, iters: 8 }; // (686) LIVE by default (a fresh key)
function tubesRigid(sc, matName) { let body = null, tubes = []; sc.traverse(o => { if (!o.isSkinnedMesh) return; if (o.material && o.material.name === matName) tubes.push(o); else body = body || o; });
  for (const t of tubes) { const sk = t.skeleton, si = sk.bones.findIndex(b => /Spine2$/.test(b.name)); if (si < 0) continue; const I = t.geometry.attributes.skinIndex, W = t.geometry.attributes.skinWeight;
    for (let i = 0; i < I.count; i++) { I.setXYZW(i, si, 0, 0, 0); W.setXYZW(i, 1, 0, 0, 0); } I.needsUpdate = W.needsUpdate = true;
    if (body) t.material = body.material; t.userData.tube = 1; t.visible = TUBES.mode === 'RIGID'; TUBES.meshes.push(t); } }
// (build 686) THE LIVE TUBES (his: "four tubes on its back need dynamic rigging ... a joint chain attached at two points"): built at load from the tube
// primitive itself -- its verts welded and split into connected TUBES; each tube's top end = its highest vertex, its other end = the vertex farthest along
// the mesh (graph distance), its arc-length s(v) = that distance / the tube's length; the rest centreline sampled at TUBES.n points. Each end is PINNED to
// the body bone whose segment (bone -> its child) lies nearest it at rest (measured: the tops on Spine2, the bottoms on a shin / foot), carried in that
// bone's frame. Every frame (tubesTick): verlet in WORLD space (inertia from his motion, gravity, damping exp(-k dt)), segment lengths + TUBES.slack, the
// interior pushed out of capsules round his spine + legs (each capsule's radius = the tubes' own rest clearance from it, so the rest pose is never inside);
// then every vertex rides the chain: centre at its s + its rest cross-section offset turned by its segment's turn off rest (in the model's frame).
function tubesBuild(sc, matName) {
  sc.updateMatrixWorld(true); const src = []; sc.traverse(o => { if (o.isSkinnedMesh && o.material && o.material.name === matName) src.push(o); }); if (!src.length) return null;
  const toL = new THREE.Matrix4().copy(sc.matrixWorld).invert(), bones = []; sc.traverse(o => { if (o.isBone && /mixamorig/.test(o.name)) bones.push(o); });
  const segDist = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / Math.max(1e-9, ab.lengthSq()))); return p.distanceTo(a.clone().addScaledVector(ab, t)); };
  const bw = b => b.getWorldPosition(new THREE.Vector3()), kid = b => b.children.find(c => c.isBone);
  const pinOf = p => { let best = null, bd = 1e9; for (const b of bones) { const k = kid(b); if (!k || /Hand|Finger|Thumb|Index|Middle|Ring|Pinky|Head|Toe_End/.test(b.name)) continue; const d = segDist(p, bw(b), bw(k)); if (d < bd) { bd = d; best = b; } }
    return { bone: best, off: best.worldToLocal(p.clone()) }; };
  const out = [];
  for (const m of src) { const geo = m.geometry, P = geo.attributes.position, n = P.count, W = [], v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); W.push(v.clone().applyMatrix4(m.matrixWorld)); }
    const key = p => p.toArray().map(x => Math.round(x * 4000)).join(','), wid = new Map(), weld = new Int32Array(n); for (let i = 0; i < n; i++) { const k = key(W[i]); if (!wid.has(k)) wid.set(k, wid.size); weld[i] = wid.get(k); }
    const par = Array.from({ length: wid.size }, (_, i) => i), f = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }, idx = geo.index ? geo.index.array : Array.from({ length: n }, (_, i) => i);
    for (let t = 0; t < idx.length; t += 3) { const a0 = weld[idx[t]]; par[f(weld[idx[t + 1]])] = f(a0); par[f(weld[idx[t + 2]])] = f(a0); }
    const adj = new Map(), wpos = new Map(); for (let i = 0; i < n; i++) wpos.set(weld[i], W[i]);
    for (let t = 0; t < idx.length; t += 3) { const a0 = weld[idx[t]], b0 = weld[idx[t + 1]], c0 = weld[idx[t + 2]]; for (const [x, y] of [[a0, b0], [b0, c0], [c0, a0]]) { (adj.get(x) || adj.set(x, []).get(x)).push(y); (adj.get(y) || adj.set(y, []).get(y)).push(x); } }
    const comps = new Map(); for (let i = 0; i < n; i++) { const r = f(weld[i]); (comps.get(r) || comps.set(r, []).get(r)).push(i); }
    const S = new Float32Array(n), T = new Int8Array(n), tubes = [];
    for (const [r, vs] of comps) { const ti = tubes.length; let top = vs[0]; for (const i of vs) if (W[i].y > W[top].y) top = i;
      const D = new Map([[weld[top], 0]]), q = [weld[top]]; while (q.length) { let bi = 0; for (let j = 1; j < q.length; j++) if (D.get(q[j]) < D.get(q[bi])) bi = j; const x = q.splice(bi, 1)[0];
        for (const y of adj.get(x) || []) { const nd = D.get(x) + wpos.get(x).distanceTo(wpos.get(y)); if (!D.has(y) || nd < D.get(y)) { D.set(y, nd); q.push(y); } } }
      let far = weld[top]; for (const [k, d] of D) if (d > D.get(far)) far = k; const tot = Math.max(1e-6, D.get(far));
      for (const i of vs) { S[i] = (D.get(weld[i]) || 0) / tot; T[i] = ti; }
      const N = TUBES.n, rest = []; for (let b = 0; b < N; b++) { const s0 = b / (N - 1), sel = vs.filter(i => Math.abs(S[i] - s0) < .5 / (N - 1) + 1e-6); const c = new THREE.Vector3(); sel.forEach(i => c.add(W[i])); rest.push(sel.length ? c.multiplyScalar(1 / sel.length) : W[top].clone()); }
      rest[0] = W[top].clone(); rest[N - 1] = wpos.get(far).clone();
      tubes.push({ rest, len: rest.slice(1).map((p, i) => p.distanceTo(rest[i])), pinA: pinOf(rest[0]), pinB: pinOf(rest[N - 1]), p: null, o: null }); }
    // the rest centre + tangent of every vertex, its cross-section offset (model frame)
    const restL = tubes.map(t => t.rest.map(p => p.clone().applyMatrix4(toL))), off = new Float32Array(n * 3), seg = new Uint8Array(n), sf = new Float32Array(n);
    for (let i = 0; i < n; i++) { const R = restL[T[i]], N = R.length, x = S[i] * (N - 1), k = Math.min(N - 2, Math.floor(x)), u = x - k; seg[i] = k; sf[i] = u;
      const c = R[k].clone().lerp(R[k + 1], u), wl = W[i].clone().applyMatrix4(toL); wl.sub(c).toArray(off, i * 3); }
    const nrm = geo.attributes.normal ? geo.attributes.normal.array.slice() : null;
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); if (nrm) g2.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); if (geo.attributes.uv) g2.setAttribute('uv', geo.attributes.uv); if (geo.index) g2.setIndex(geo.index);
    // the rest normals, in the model frame (the bind is a pure scale + turn: its rotation applies)
    const rq = new THREE.Quaternion(); new THREE.Matrix4().multiplyMatrices(toL, m.matrixWorld).decompose(new THREE.Vector3(), rq, new THREE.Vector3());
    const nr = nrm ? new Float32Array(n * 3) : null; if (nr) for (let i = 0; i < n; i++) v.fromArray(nrm, i * 3).applyQuaternion(rq).normalize().toArray(nr, i * 3);
    { const aT = new Float32Array(n); for (let i = 0; i < n; i++) aT[i] = T[i]; g2.setAttribute('aS', new THREE.BufferAttribute(S.slice(), 1)); g2.setAttribute('aT', new THREE.BufferAttribute(aT, 1)); } // (706) arc length + tube index: the glow pulse
    const live = new THREE.Mesh(g2, m.material); live.frustumCulled = false; live.castShadow = true; live.visible = false; live.userData.tubeLive = 1;
    out.push({ src: m, live, tubes, restL, T, S, seg, sf, off, nr, restTan: restL.map(R => R.slice(1).map((p, i) => p.clone().sub(R[i]).normalize())) }); }
  return out; }
// (build 706) ROACH's TUBE GLOW: his live tubes get their own copy of the body material (+ his HERO GLOW keys) with a CYAN pulse travelling down each tube
// along its arc length (aS; each tube its own phase, aT) over a faint steady inner glow, brighter at night (uHGNight); TUBEGLOW.k = the ROACH GLOW switch
const TUBEGLOW = { k: { value: 1 }, apply: null };
function tubePulsePatch(m) { const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, { uTubeK: TUBEGLOW.k, uGT: GLOWU.uGT }, HGU);
    sh.vertexShader = 'attribute float aS; attribute float aT; varying float vTS; varying float vTT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTS = aS; vTT = aT;');
    const gt = /uniform float uGT\b/.test(sh.fragmentShader) ? '' : 'uniform float uGT;', nt = /uniform float uHGNight\b/.test(sh.fragmentShader) ? '' : 'uniform float uHGNight;';
    sh.fragmentShader = `varying float vTS; varying float vTT; uniform float uTubeK; ${gt} ${nt}\n` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float w = fract(vTS * 1.1 - uGT * .38 + vTT * .27), p = smoothstep(0., .02, w) * (1. - smoothstep(.02, .1, w));   /* (752) a THIN travelling band (a wide one over the pink read as grey: 'not textured') */
        totalEmissiveRadiance += vec3(.22, .9, 1.) * 1.4 * p * uTubeK * uHGNight * step(-.5, vTT); }   /* (752) only the tubes: the body's verts carry aT = -1 */`); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|tubeglow'; }; m.needsUpdate = true; }
const _ubV = new THREE.Vector3(), _ubW = new THREE.Vector3(), _ubQ = new THREE.Quaternion(), _ubM = new THREE.Matrix4(), _ubC = new THREE.Vector3();
function tubesTick(rec, dt) { if (!rec || !rec.tubes || !rec.scene.parent) return; const live = TUBES.mode === 'LIVE';
  for (const T of rec.tubes) { T.live.visible = live && rec.scene.visible; T.src.visible = TUBES.mode === 'RIGID';
    // (build 752, his: 'ROACH's tubes aren't textured'): they were -- but the HIDDEN rigid tubes' X-RAY twins (01 xrayChar: drawn where something is in front of
    // them) were drawn over them, pale cyan, since the live tubes sit right in front of the rigid ones. The twin follows its source; the live tube writes the stencil
    if (T.twin === undefined) { T.twin = null; T.src.parent && T.src.parent.traverse(o => { if (o.userData.xray && o.geometry === T.src.geometry) T.twin = o; });
      for (const m of [].concat(T.live.material)) { m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp; } }
    if (T.twin) T.twin.visible = T.src.visible; }
  if (!live) return; dt = Math.min(.05, Math.max(1e-4, dt)); const sc = rec.scene; sc.updateMatrixWorld(true); _ubM.copy(sc.matrixWorld).invert();
  const B = n => { let b = null; sc.traverse(o => { if (!b && o.isBone && o.name.endsWith(n)) b = o; }); return b; };
  if (!rec.tubeCaps) rec.tubeCaps = [['Hips', 'Neck'], ['LeftUpLeg', 'LeftLeg'], ['LeftLeg', 'LeftFoot'], ['RightUpLeg', 'RightLeg'], ['RightLeg', 'RightFoot']].map(([a, b]) => ({ a: B(a), b: B(b), r: null })).filter(c => c.a && c.b);
  const caps = rec.tubeCaps.map(c => ({ c, a: c.a.getWorldPosition(new THREE.Vector3()), b: c.b.getWorldPosition(new THREE.Vector3()) }));
  const damp = Math.exp(-TUBES.damp * dt), g = TUBES.grav * dt * dt, ws = sc.getWorldScale(_ubW).x;
  for (const M of rec.tubes) { for (const t of M.tubes) { const N = t.rest.length, A = t.pinA.bone.localToWorld(t.pinA.off.clone()), Z = t.pinB.bone.localToWorld(t.pinB.off.clone());
      if (!t.p || t.p[0].distanceTo(A) > 1.5) { t.p = t.rest.map(p => p.clone().applyMatrix4(sc.matrixWorld)); t.o = t.p.map(p => p.clone()); } // first frame / a teleport: from the rest shape
      for (let i = 1; i < N - 1; i++) { const p = t.p[i], o = t.o[i]; _ubV.subVectors(p, o).multiplyScalar(damp); o.copy(p); p.add(_ubV); p.y -= g; }
      t.p[0].copy(A); t.p[N - 1].copy(Z); t.o[0].copy(A); t.o[N - 1].copy(Z);
      for (let it = 0; it < TUBES.iters; it++) {
        for (let i = 0; i < N - 1; i++) { const a = t.p[i], b = t.p[i + 1], L = t.len[i] * ws * (1 + TUBES.slack); _ubV.subVectors(b, a); const d = _ubV.length() || 1e-6, k = (d - L) / d;
          const wa = i === 0 ? 0 : .5, wb = i + 1 === N - 1 ? 0 : .5, s = wa + wb; if (!s) continue; a.addScaledVector(_ubV, k * wa / s); b.addScaledVector(_ubV, -k * wb / s); }
        for (let i = 2; i < N - 2; i++) for (const C of caps) { // the body: out of each capsule (radius measured once, from the rest shape's clearance)
          if (C.c.r == null) { let r = 1; for (const p of t.rest.slice(2, -2)) { const q = p.clone().applyMatrix4(sc.matrixWorld), ab = C.b.clone().sub(C.a), u = Math.max(0, Math.min(1, q.clone().sub(C.a).dot(ab) / ab.lengthSq())); r = Math.min(r, q.distanceTo(C.a.clone().addScaledVector(ab, u))); } C.c.r = Math.min(.14, r * .9) / ws; }
          const p = t.p[i], ab = _ubC.subVectors(C.b, C.a), u = Math.max(0, Math.min(1, _ubV.subVectors(p, C.a).dot(ab) / Math.max(1e-9, ab.lengthSq()))), cp = C.a.clone().addScaledVector(ab, u), d = p.distanceTo(cp), R = C.c.r * ws;
          if (d < R && d > 1e-6) p.lerp(cp, 1 - R / d); } } }
    // skin: every vertex on its segment (model frame)
    const pos = M.live.geometry.attributes.position, nrm = M.live.geometry.attributes.normal, L = M.tubes.map(t => t.p.map(p => p.clone().applyMatrix4(_ubM)));
    const Q = M.tubes.map((t, ti) => L[ti].slice(1).map((p, i) => new THREE.Quaternion().setFromUnitVectors(M.restTan[ti][i], _ubV.subVectors(p, L[ti][i]).normalize())));
    for (let i = 0; i < pos.count; i++) { const ti = M.T[i], k = M.seg[i], u = M.sf[i], P = L[ti], q = _ubQ.copy(Q[ti][k]); if (k + 1 < Q[ti].length && u > .5) q.slerp(Q[ti][k + 1], u - .5); else if (k > 0 && u < .5) q.slerp(Q[ti][k - 1], .5 - u);
      _ubC.copy(P[k]).lerp(P[k + 1], u).add(_ubV.fromArray(M.off, i * 3).applyQuaternion(q)); pos.setXYZ(i, _ubC.x, _ubC.y, _ubC.z);
      if (nrm && M.nr) { _ubV.fromArray(M.nr, i * 3).applyQuaternion(q); nrm.setXYZ(i, _ubV.x, _ubV.y, _ubV.z); } }
    pos.needsUpdate = true; if (nrm) nrm.needsUpdate = true; } }
// (build 722) SKINS (his: an 'ULTIMATE skin' for CYANIDE X -- "I'll probably do more"): def.skins = [{ name: 'DEFAULT' }, { name, map: url }, ...] -- the same UVs as the
// model's own atlas. The chosen skin (per hero, santa.skin.<id>) swaps the body material's MAP for that texture with the original's settings (flip / offset /
// colour space / wrap / channel -- the same shader, nothing recompiles); each skin texture is uploaded to the GPU as soon as it loads (renderer.initTexture),
// so a swap never hitches. The spot glow keys read the texture's own colour per pixel, so they follow the new skin.
const SKINT = {};
function skinIdx(id) { try { return Math.max(0, parseInt(localStorage.getItem('santa.skin.' + id) || '0', 10) || 0); } catch (e) { return 0; } }
function skinApply(rec, i) { const def = rec.def, S = def.skins; if (!S || !S.length) return; i = ((i % S.length) + S.length) % S.length; if (!skinOwned(S[i])) i = 0; rec.skin = i;
  if (!rec.skinMats) { rec.skinMats = []; rec.scene.traverse(o => { if (o.isMesh && !o.userData.xray) for (const m of [].concat(o.material)) if (m && m.map && !rec.skinMats.some(e => e.m === m)) rec.skinMats.push({ m, map0: m.map }); }); }
  const put = t => { if (rec.skin !== i) return; for (const e of rec.skinMats) { const o = e.map0; e.m.map = t; } }; // (no re-upload: flip + colour space were set before its one upload)
  const url = S[i].map; if (!url) { put(rec.skinMats[0] ? rec.skinMats[0].map0 : null); return; }
  if (SKINT[url] && SKINT[url].ready) { put(SKINT[url].t); return; }
  if (!SKINT[url]) { SKINT[url] = { t: null, ready: false, wait: [] }; texL.load(url + '?v=' + BUILD, t0 => { const pr = typeof MEMSAFE !== 'undefined' && MEMSAFE.cap && typeof bmpShrinkTex === 'function' ? bmpShrinkTex(t0, 1024) : null; /* (SKIN DROP-IN) on a phone a skin is 1024, like the heroes' own maps (1275) */ (pr ? pr.then(n => n || t0, () => t0) : Promise.resolve(t0)).then(t => { const o = rec.skinMats[0] && rec.skinMats[0].map0; if (o) { t.flipY = o.flipY; t.colorSpace = o.colorSpace; t.wrapS = o.wrapS; t.wrapT = o.wrapT; t.minFilter = o.minFilter; t.magFilter = o.magFilter; t.generateMipmaps = o.generateMipmaps; t.anisotropy = o.anisotropy; t.offset.copy(o.offset); t.repeat.copy(o.repeat); t.rotation = o.rotation; t.center.copy(o.center); t.channel = o.channel; } /* every sampler setting BEFORE its one upload (a wrap changed after it stayed clamp: stripes) */ try { renderer.initTexture(t); } catch (e) {} SKINT[url].t = t; SKINT[url].ready = true; for (const f of SKINT[url].wait.splice(0)) f(t); }); }); }
  SKINT[url].wait.push(put); }
// SKIN DROP-IN (BUNNY's three skins, his: they arrive later, no code change): any hero's skins are found at load in images/skins/<hero id>/ -- 1.webp, 2.webp ...
// (the same UVs as the model's own map; .webp, any size, 2048 is plenty: a phone gets 1024). Only HEAD requests until one is picked: a skin's texture loads
// when it is chosen. Optional images/skins/<hero id>/skins.json: [{ "file": "1.webp", "name": "NEON", "rarity": "rare" }, ...] names them (else SKIN 1, 2 ...).
// Each becomes a COSMETICS item (slot 'skin', id skin_<hero>_<n>): wearable when owned (03f cosOwned: STOCK / her inventory / DEV UNLOCK ALL); DEFAULT is free.
// (1318, his: "I'm on Bunny and I can't change her skin") drop-in skins are FREE (rarity 'stock') until the loot / store goes live -- skins.json can still mark
// one "rare" (locked). And a probe only counts a REAL file: the live host (Cloudflare Pages, no 404.html) answers a missing path with index.html + 200, so
// HEAD n.webp "found" skins 4..12 that were the HTML page (locked rares: the arrows skipped every one) -- now a skin needs an image/* content type, skins.json a json one.
const SKINF = { max: 12, done: {} };
function skinOwned(e) { return !e || !e.cos || typeof cosOwned !== 'function' || cosOwned(e.cos); }
async function skinFind(rec) { const def = rec.def, id = def.id; if (SKINF.done[id]) return; SKINF.done[id] = 1; const dir = './images/skins/' + id + '/'; let list = null;
  try { const r = await fetch(dir + 'skins.json?v=' + BUILD, { cache: 'no-cache' }); if (r.ok && /json/i.test(r.headers.get('content-type') || '')) list = await r.json(); } catch (e) {}
  if (!Array.isArray(list)) { list = []; for (let n = 1; n <= SKINF.max; n++) { let ok = false; try { const r = await fetch(dir + n + '.webp?v=' + BUILD, { method: 'HEAD', cache: 'no-cache' }); ok = r.ok && /^image\//i.test(r.headers.get('content-type') || ''); } catch (e) {} if (!ok) break; list.push({ file: n + '.webp' }); } }
  if (!list.length) return; def.skins = def.skins || [{ name: 'DEFAULT' }];
  list.forEach((L, k) => { const n = k + 1, cid = 'skin_' + id + '_' + n, name = L.name ? String(L.name).toUpperCase() : null, map = dir + L.file;
    if (def.skins.some(e => e.map === map)) return; def.skins.push({ name, map, cos: cid, auto: !name, n });
    if (typeof COS !== 'undefined' && !COS.items.some(i => i.id === cid)) COS.items.push({ id: cid, name: name || 'SKIN ' + n, slot: 'skin', hero: id, rarity: L.rarity || 'stock', series: L.series || null }); });
  /* (1514) skinFirst: a drop-in file that LEADS (her new standard look): it moves to slot 1, the model's own texture follows as ORIGINAL. Unnamed skins are named by
     their SLOT ("SKIN 3" sits at 3 / 4), so the counter and the name agree */
  if (def.skinFirst && !def.skinsOrdered) { def.skinsOrdered = 1; const fi = def.skins.findIndex(e => e.n === def.skinFirst); if (fi > 0) { const [f] = def.skins.splice(fi, 1); def.skins.unshift(f); const o = def.skins.find(e => !e.map); if (o) o.name = 'ORIGINAL'; } }
  def.skins.forEach((e, i) => { if (e.auto || !e.name) e.name = e.map ? 'SKIN ' + (i + 1) : (e.name || 'DEFAULT'); if (e.cos && typeof COS !== 'undefined') { const it = COS.items.find(q => q.id === e.cos); if (it) it.name = e.name; } });
  const want = skinIdx(id); if (def.skins[want] && (want || def.skins[want].map)) skinApply(rec, want); }
function skinSet(id, i) { const rec = RECS[id]; if (!rec || !rec.def.skins) return; const n = rec.def.skins.length; i = ((i % n) + n) % n; try { localStorage.setItem('santa.skin.' + id, String(i)); } catch (e) {} skinApply(rec, i); }
// (build 739) HER WAIST RIBBONS (his: 'one on her waist in the front, one in the back -- dynamic rig joints, and a collider so they don't go through her legs').
// They are welded into her body mesh (weighted to the thighs / hips), so at load: the cloth is FOUND -- seeded by the verts hanging between her legs (|x| < seedX,
// below the crotch) on each side (front z > 0 / back z < 0), then flood-filled over the mesh (welded) inside the panel's box (|x| < boxX, y between the hem and
// the belt, the same side) -- and RE-SKINNED onto a new chain of WRIB.n bones per ribbon (children of Hips, added to her skeleton): a vertex t of the way down
// from the belt blends from its own weights (t ~ 0, sewn to the belt) onto the two nearest chain bones (smoothstep). Each frame (ribbonTick): verlet points in
// world space (her motion's inertia, gravity, a little wind, damping), the first pinned to the belt; pushed out of capsules round her thighs + shins (radius:
// the cloth's own rest clearance, so rest is never inside); each chain bone turned so its rest direction lies on its segment. WRIB.mode LIVE / STIFF, WRIB.swing.
const WRIB = { mode: (() => { try { const v = localStorage.getItem('santa.ribbons3'); return v === 'STIFF' || v === 'OFF' ? v : 'LIVE'; } catch (e) { return 'LIVE'; } /* (746) the redo: LIVE again by default, a fresh key */ })() /* (build 744, his: 'horrendous... hanging very low, her butt caught in it, stretching') -- OFF (her original skin, no cut) is the default until the redo */, swing: (() => { try { const v = parseFloat(localStorage.getItem('santa.ribswing')); return isFinite(v) ? v : 1; } catch (e) { return 1; } })(),
  n: 5, maxOffCloth: .035, seedX: .035, boxX: .075, sat: .64, edge: .22, hops: 8, k: 9, maxOff: .045, dry: (() => { try { return localStorage.getItem('santa.ribdry') === '1'; } catch (e) { return false; } })(), belt: .985, damp: 2.6, grav: 9.8, wind: .35, iters: 6 };
function ribbonBuild(sc) {
  sc.updateMatrixWorld(true); let sk = null; sc.traverse(o => { if (!sk && o.isSkinnedMesh) sk = o; }); if (!sk) return null;
  const hips = sk.skeleton.bones.find(b => /Hips$/.test(b.name)), lup = sk.skeleton.bones.find(b => /LeftUpLeg$/.test(b.name)); if (!hips || !lup) return null;
  const geo = sk.geometry, P = geo.attributes.position, n = P.count, v = new THREE.Vector3(), W = [];
  for (let i = 0; i < n; i++) { sk.getVertexPosition(i, v); W.push(v.clone().applyMatrix4(sk.matrixWorld)); }
  const hy = hips.getWorldPosition(new THREE.Vector3()), crotch = lup.getWorldPosition(new THREE.Vector3()).y, H = sc.getWorldScale(new THREE.Vector3()).x || 1;
  const toM = new THREE.Matrix4().copy(sc.matrixWorld).invert(), Mv = W.map(p => p.clone().applyMatrix4(toM)); // model frame (metres at game scale x her own scale)
  const unit = hy.clone().applyMatrix4(toM).y / (hy.y || 1), U = x => x * unit;   // world -> model length
  const key = p => p.toArray().map(x => Math.round(x * 4000)).join(','), wid = new Map(), weld = new Int32Array(n); for (let i = 0; i < n; i++) { const k = key(W[i]); if (!wid.has(k)) wid.set(k, wid.size); weld[i] = wid.get(k); }
  const adj = new Map(), idx = geo.index.array; for (let t = 0; t < idx.length; t += 3) { const a0 = weld[idx[t]], b0 = weld[idx[t + 1]], c0 = weld[idx[t + 2]]; for (const [x, y] of [[a0, b0], [b0, c0], [c0, a0]]) { (adj.get(x) || adj.set(x, []).get(x)).push(y); (adj.get(y) || adj.set(y, []).get(y)).push(x); } }
  const byW = new Map(); for (let i = 0; i < n; i++) (byW.get(weld[i]) || byW.set(weld[i], []).get(weld[i])).push(i);
  const Mh = hy.clone().applyMatrix4(toM), beltY = Mh.y * WRIB.belt * 1.0, lowY = crotch;
  // (the leg armour is welded to the cloth: a flood by position alone ran down her legs -- his panels are CRIMSON fabric (hue ~335-358, saturated), the armour pink-magenta
  // (~320), her skin pale): a texel colour gate keeps the flood on the cloth
  const fab = new Uint8Array(n); { const map = sk.material && sk.material.map, im = map && map.image, UV = geo.attributes.uv;
    if (im && UV) { const cw = 512, cv = document.createElement('canvas'); cv.width = cv.height = cw; const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, cw, cw); const px = cx.getImageData(0, 0, cw, cw).data, uv = new THREE.Vector2();
      for (let i = 0; i < n; i++) { uv.set(UV.getX(i), UV.getY(i)); map.transformUv(uv); const X = Math.min(cw - 1, Math.max(0, Math.floor(uv.x * cw))), Y = Math.min(cw - 1, Math.max(0, Math.floor(uv.y * cw))), k = (Y * cw + X) * 4;
        const R = px[k] / 255, G = px[k + 1] / 255, B2 = px[k + 2] / 255, mx = Math.max(R, G, B2), mn = Math.min(R, G, B2), d = mx - mn, sat = d / Math.max(mx, 1e-3), hue = d < 1e-4 ? 0 : (mx === R ? ((G - B2) / d + 6) % 6 : mx === G ? (B2 - R) / d + 2 : (R - G) / d + 4) * 60;
        fab[i] = (hue > 333 || hue < 4) && sat > WRIB.sat && mx > .25 ? 1 : 0; } } else fab.fill(1); }
  const cy = lowY - (Mh.y - lowY) * .2;  // seeds: below the crotch
  const out = [];
  for (const side of [1, -1]) {
    const inBox = i => fab[i] && Math.abs(Mv[i].x - Mh.x) < U(WRIB.boxX) && (Mv[i].z - Mh.z) * side > U(.02) && Mv[i].y < Mh.y + U(.06);
    const seeds = []; for (let i = 0; i < n; i++) if (Math.abs(Mv[i].x - Mh.x) < U(WRIB.seedX) && Mv[i].y < cy && inBox(i)) seeds.push(weld[i]);
    if (seeds.length < 3) continue;
    const seen = new Set(seeds), q = seeds.slice(); while (q.length) { const x = q.pop(); for (const y of adj.get(x) || []) { if (seen.has(y)) continue; const i = byW.get(y)[0]; if (!inBox(i)) continue; seen.add(y); q.push(y); } }
    const verts = []; for (const w of seen) for (const i of byW.get(w)) verts.push(i);
    if (verts.length < 20) continue;
    // (build 746, his: 'her butt cheeks were caught in it ... stretching'): the panel's sides are welded to the skin round it -- a vertex's share of the chain fades to 0
    // toward ANY non-cloth neighbour (graph distance over the welded mesh, WRIB.edge of the panel's length), so a seam never stretches
    const dist = new Map(), dq = []; for (const w of seen) if ((adj.get(w) || []).some(y => !seen.has(y))) { dist.set(w, 0); dq.push(w); }
    while (dq.length) { let bi2 = 0; for (let j = 1; j < dq.length; j++) if (dist.get(dq[j]) < dist.get(dq[bi2])) bi2 = j; const x = dq.splice(bi2, 1)[0], px = Mv[byW.get(x)[0]];
      for (const y of adj.get(x) || []) { if (!seen.has(y)) continue; const nd = dist.get(x) + px.distanceTo(Mv[byW.get(y)[0]]); if (!dist.has(y) || nd < dist.get(y) - 1e-9) { dist.set(y, nd); dq.push(y); } } } (WRIB.found = WRIB.found || {})[side > 0 ? 'front' : 'back'] = verts.length;
    let top = -1e9, bot = 1e9; for (const i of verts) { top = Math.max(top, Mv[i].y); bot = Math.min(bot, Mv[i].y); }
    // the chain: WRIB.n points down the panel's centre (each height band's centroid)
    const N = WRIB.n, pts = []; for (let k = 0; k < N; k++) { const y0 = top - (top - bot) * k / (N - 1), sel = verts.filter(i => Math.abs(Mv[i].y - y0) < (top - bot) / (N - 1) * .6); const c = new THREE.Vector3(); sel.forEach(i => c.add(Mv[i])); pts.push(sel.length ? c.multiplyScalar(1 / sel.length) : new THREE.Vector3(Mh.x, y0, Mh.z + side * U(.1))); }
    // (746) each chain point IS a panel vertex (the nearest to its band's centre, the top one at the belt): its ORIGINAL skinning is kept, so every frame the chain's
    // TARGET is exactly where her own rig puts her modelled cloth -- the sim only swings around that (no droop, no stretch: rest = the modelled shape)
    const SIo = geo.attributes.skinIndex, SWo = geo.attributes.skinWeight, PB = geo.attributes.position, vk = pts.map((c, k) => { let best = verts[0], bd = 1e9; for (const i of verts) { const d = Mv[i].distanceTo(c) + (k === 0 ? Math.abs(Mv[i].y - top) * 4 : 0); if (d < bd) { bd = d; best = i; } } return best; });
    for (let k = 0; k < N; k++) pts[k] = Mv[vk[k]].clone();
    const tgt = vk.map(i => ({ p: new THREE.Vector3().fromBufferAttribute(PB, i), ix: [0, 1, 2, 3].map(j => SIo.getComponent(i, j)), w: [0, 1, 2, 3].map(j => SWo.getComponent(i, j)) }));
    out.push({ side, verts, top, bot, pts, tgt, edgeD: new Map(verts.map(i => [i, dist.get(weld[i]) || 0])) }); }
  if (!out.length) return null;
  // the bones: a chain under Hips per ribbon; identity local turns (so each bone's rest WORLD turn = the hips' rest turn), positions = the rest points
  const hipsBind = sk.skeleton.boneInverses[sk.skeleton.bones.indexOf(hips)], hipsInv = new THREE.Matrix4().copy(hips.matrixWorld).invert(), skel = sk.skeleton, bones = skel.bones.slice(), inv = skel.boneInverses.slice();
  for (const R of out) { R.bones = []; let parent = hips, prevW = null;
    for (let k = 0; k < R.pts.length - 1; k++) { const b = new THREE.Bone(); b.name = 'ribbon_' + (R.side > 0 ? 'front' : 'back') + '_' + k; const w = R.pts[k].clone().applyMatrix4(sc.matrixWorld);
      parent.add(b); parent.updateMatrixWorld(true); b.position.copy(parent.worldToLocal(w.clone())); if (parent !== hips) { const ps = parent.getWorldScale(new THREE.Vector3()); } b.updateMatrixWorld(true);
      bones.push(b); inv.push(new THREE.Matrix4().copy(b.matrixWorld).invert().multiply(hips.matrixWorld).multiply(hipsBind)); R.bones.push(b); parent = b; } // (746) in the BIND space: bind(b) = bind(hips) * hips^-1 * b -- the rig was resized after its binds were made (741's bind used the resized world: the cloth was skinned 1.78x off -- the stretching)
    R.restDir = R.pts.slice(1).map((p, k) => p.clone().sub(R.pts[k]).normalize()); R.len = R.pts.slice(1).map((p, k) => p.distanceTo(R.pts[k])); }
  if (WRIB.dry) { for (const R of out) for (const b of R.bones) b.removeFromParent(); const sel = new Set(out.flatMap(R => R.verts)), edges = []; for (let t = 0; t < idx.length; t += 3) { const tri = [idx[t], idx[t + 1], idx[t + 2]]; if (!tri.some(i => sel.has(i))) continue; for (let j = 0; j < 3; j++) { const a0 = tri[j], b0 = tri[(j + 1) % 3]; edges.push(a0, b0, W[a0].distanceTo(W[b0])); } } return { mesh: sk, R: [], edges, dry: 1 }; } // (746, debug: santa.ribdry=1 -- the cut + stats only, her own skinning)
  const ns = new THREE.Skeleton(bones, inv); sk.bind(ns, sk.bindMatrix);
  // re-skin the cloth
  const SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, base = skel.bones.length; let bi = base;
  for (const R of out) { const nb = R.bones.length;
    // (746) the fade measured in TRIANGLE HOPS over the raw index graph (+ welded twins) from any vertex outside the cloth: hop 0 = on the seam
    const inR = new Set(R.verts), hop = new Map(), hq2 = []; const nbr = new Map(); for (let t2 = 0; t2 < idx.length; t2 += 3) { const tri = [idx[t2], idx[t2 + 1], idx[t2 + 2]]; for (const x of tri) for (const y of tri) if (x !== y) (nbr.get(x) || nbr.set(x, new Set()).get(x)).add(y); }
    for (const i of R.verts) { const tw = byW.get(weld[i]); let out0 = tw.some(j => !inR.has(j)); if (!out0) for (const y of nbr.get(i) || []) if (!inR.has(y)) { out0 = true; break; } if (out0) { hop.set(i, 0); hq2.push(i); } }
    for (let h = 0; h < hq2.length; h++) { const x = hq2[h], d = hop.get(x); for (const y of [...(nbr.get(x) || []), ...byW.get(weld[x])]) if (inR.has(y) && !hop.has(y)) { hop.set(y, d + 1); hq2.push(y); } }
    for (const i of R.verts) { const t = Math.max(0, Math.min(1, (R.top - Mv[i].y) / Math.max(1e-6, R.top - R.bot))), e = Math.min(1, (hop.has(i) ? hop.get(i) : 99) / WRIB.hops), wd = t * t * (3 - 2 * t) * Math.min(1, t * 4) * e * e * (3 - 2 * e);
      const x = t * nb - .5, k0 = Math.max(0, Math.min(nb - 1, Math.floor(x))), k1 = Math.min(nb - 1, k0 + 1), u = Math.max(0, Math.min(1, x - k0));
      const own = [0, 1, 2, 3].map(j => [SI.getComponent(i, j), SW.getComponent(i, j)]).sort((a, b) => b[1] - a[1]), os = own[0][1] + own[1][1] || 1;
      if (wd < .02) continue; /* (746) no chain share: her own four weights, untouched (renormalising onto two moved it off its neighbours) */
      if (wd < .5) { const kn = u < .5 ? k0 : k1, s3 = own[0][1] + own[1][1] + own[2][1] || 1;   /* near the seam: ONE chain slot, three of her own weights kept */
        SI.setXYZW(i, own[0][0], own[1][0], own[2][0], bi + kn); SW.setXYZW(i, own[0][1] / s3 * (1 - wd), own[1][1] / s3 * (1 - wd), own[2][1] / s3 * (1 - wd), wd); continue; }
      SI.setXYZW(i, own[0][0], own[1][0], bi + k0, bi + k1); SW.setXYZW(i, own[0][1] / os * (1 - wd), own[1][1] / os * (1 - wd), wd * (k0 === k1 ? 1 : 1 - u), k0 === k1 ? 0 : wd * u); }
    bi += nb; }
  SI.needsUpdate = SW.needsUpdate = true;
  const sel = new Set(out.flatMap(R => R.verts)), edges = []; for (let t = 0; t < idx.length; t += 3) { const tri = [idx[t], idx[t + 1], idx[t + 2]]; if (!tri.some(i => sel.has(i))) continue; for (let j = 0; j < 3; j++) { const a0 = tri[j], b0 = tri[(j + 1) % 3]; edges.push(a0, b0, W[a0].distanceTo(W[b0])); } }
  return { mesh: sk, R: out, edges }; }
// (746, debug: JAX.ribStat) the ribbon triangles' worst edge stretch vs rest, in the current pose
function ribStat() { const rec = RECS[charId], RB = rec && rec.ribbons; if (!RB) return null; const sk = RB.mesh, a = new THREE.Vector3(), b = new THREE.Vector3(); sk.updateMatrixWorld(true); let worst = 0, n = 0;
  const ws = rec.scene.getWorldScale(new THREE.Vector3()).x || 1;
  for (let k = 0; k < RB.edges.length; k += 3) { const r = RB.edges[k + 2]; if (r < 1e-5) continue; sk.getVertexPosition(RB.edges[k], a).applyMatrix4(sk.matrixWorld); sk.getVertexPosition(RB.edges[k + 1], b).applyMatrix4(sk.matrixWorld); const q = a.distanceTo(b) / (r * ws); if (q > worst) { worst = q; RB.wE = k; } n++; }
  const SI = sk.geometry.attributes.skinIndex, SW = sk.geometry.attributes.skinWeight, base = sk.skeleton.bones.length - RB.R.reduce((t, R) => t + R.bones.length, 0), info = i => { let c = 0; for (let j = 0; j < 4; j++) if (SI.getComponent(i, j) >= base) c += SW.getComponent(i, j); const v = new THREE.Vector3().fromBufferAttribute(sk.geometry.attributes.position, i).applyMatrix4(sk.bindMatrix); return { chain: +c.toFixed(2), bindY: +v.y.toFixed(3), bindZ: +v.z.toFixed(3), bindX: +v.x.toFixed(3), top: [0, 1, 2, 3].map(j => sk.skeleton.bones[SI.getComponent(i, j)].name.replace('mixamorig_', '') + ':' + SW.getComponent(i, j).toFixed(2)).join(' ') }; };
  const wi = RB.wE; return { worstStretch: +worst.toFixed(3), edges: n, a: wi != null ? info(RB.edges[wi]) : null, b: wi != null ? info(RB.edges[wi + 1]) : null, rest: wi != null ? +RB.edges[wi + 2].toFixed(4) : null }; }
const _rbA = new THREE.Vector3(), _rbB = new THREE.Vector3(), _rbQ = new THREE.Quaternion(), _rbP = new THREE.Quaternion(), _rbD = new THREE.Vector3();
function ribbonTick(rec, dt) { const RB = rec && rec.ribbons; if (!RB || RB.dry || RB.cloth || !rec.scene.parent) return; const sc = rec.scene; dt = Math.min(.05, Math.max(1e-4, dt));
  const sk = RB.mesh, hips = RB.R[0].bones[0].parent, ws = sc.getWorldScale(new THREE.Vector3()).x || 1; sc.updateMatrixWorld(true);
  const hq = hips.getWorldQuaternion(new THREE.Quaternion()), stiff = WRIB.mode === 'STIFF' || WRIB.swing <= 0;
  // the animated TARGET of a chain point: its vertex skinned by its ORIGINAL weights (three's own formula: bindInv * sum w (bone * boneInverse) * bind * p, then the mesh)
  const B = sk.skeleton.bones, BI = sk.skeleton.boneInverses, m4 = new THREE.Matrix4(), tv = new THREE.Vector3();
  const target = (T, out) => { out.set(0, 0, 0); const p0 = tv.copy(T.p).applyMatrix4(sk.bindMatrix); for (let j = 0; j < 4; j++) { const w = T.w[j]; if (w <= 0) continue; m4.multiplyMatrices(B[T.ix[j]].matrixWorld, BI[T.ix[j]]); out.addScaledVector(p0.clone().applyMatrix4(m4), w); }
    return out.applyMatrix4(sk.bindMatrixInverse).applyMatrix4(sk.matrixWorld); };
  if (!rec.ribCaps) { const Bn = n => B.find(b => b.name.endsWith(n)); rec.ribCaps = [['LeftUpLeg', 'LeftLeg'], ['RightUpLeg', 'RightLeg'], ['LeftLeg', 'LeftFoot'], ['RightLeg', 'RightFoot']].map(([a, b]) => ({ a: Bn(a), b: Bn(b), r: null })).filter(c => c.a && c.b); }
  const caps = rec.ribCaps.map(c => ({ c, a: c.a.getWorldPosition(new THREE.Vector3()), b: c.b.getWorldPosition(new THREE.Vector3()) }));
  const sw = Math.max(0, WRIB.swing), damp = Math.exp(-WRIB.damp * dt), pull = 1 - Math.exp(-dt * WRIB.k / Math.max(.25, sw)), g = WRIB.grav * dt * dt * ws * .25 * sw, t = performance.now() / 1000;
  for (const R of RB.R) { const N = R.tgt.length, T = R.tgt.map(q => target(q, new THREE.Vector3()));
    if (!R.p || R.p[0].distanceTo(T[0]) > 1.5 * ws || stiff) { R.p = T.map(p => p.clone()); R.o = T.map(p => p.clone()); }
    else { R.p[0].copy(T[0]); R.o[0].copy(T[0]); const wind = WRIB.wind * sw * ws * dt * dt;
      for (let k = 1; k < N; k++) { const p = R.p[k], o = R.o[k]; _rbD.subVectors(p, o).multiplyScalar(damp); o.copy(p); p.add(_rbD); p.y -= g;
        p.lerp(T[k], pull); p.x += wind * Math.sin(t * 1.7 + k + R.side); p.z += wind * .6 * Math.sin(t * 1.3 + k * .7);
        const off = _rbD.subVectors(p, T[k]), mx = WRIB.maxOff * sw * ws * k / (N - 1); if (off.length() > mx) p.copy(T[k]).addScaledVector(off.normalize(), mx);   // a swing, never a droop
        for (const C of caps) { const ab = _rbA.subVectors(C.b, C.a);
          if (C.c.r == null) { let r = .2; for (const Q of RB.R) for (let j = 1; j < Q.pts.length; j++) { const q = Q.pts[j].clone().applyMatrix4(sc.matrixWorld), u = Math.max(0, Math.min(1, q.clone().sub(C.a).dot(ab) / ab.lengthSq())); r = Math.min(r, q.distanceTo(C.a.clone().addScaledVector(ab, u))); } C.c.r = Math.min(.09, r * .85) / ws; }
          const u = Math.max(0, Math.min(1, _rbB.subVectors(p, C.a).dot(ab) / Math.max(1e-9, ab.lengthSq()))), cp = C.a.clone().addScaledVector(ab, u), d = p.distanceTo(cp), Rr = C.c.r * ws;
          if (d < Rr && d > 1e-6) p.lerp(cp, 1 - Rr / d); } } }
    // the chain onto the points: its root at the first target (in the hips' frame), each bone turned so its rest direction lies along its segment
    R.bones[0].position.copy(hips.worldToLocal(R.p[0].clone())); R.bones[0].updateMatrixWorld(true);
    for (let k = 0; k < N - 1; k++) { const b = R.bones[k]; _rbA.copy(R.restDir[k]).applyQuaternion(hq); _rbB.subVectors(R.p[k + 1], R.p[k]).normalize();
      _rbQ.setFromUnitVectors(_rbA, _rbB).multiply(hq); b.parent.getWorldQuaternion(_rbP); b.quaternion.copy(_rbP.invert().multiply(_rbQ)); b.updateMatrixWorld(true); } } }
// (build 759) HIS OWN CLOTH RIG (his models/characters/cyanide_base.glb: 'joint chains called cloth base, then cloth 0, 1, 2 ... one front, one back -- I forgot to parent
// them to the hips -- colliders parented to the left / right UpLeg, make them invisible'). At load: each chain root (/cloth_base/) is moved under Hips keeping its
// world rest (the skin's binds are untouched: a bind is the bone's own bind-time world, whoever its parent); his collider meshes are hidden and measured as
// capsules on their UpLegs (their local box: the long axis, radius = the mean of the other half-extents), + the shins. Every frame (clothTick): the chain is put
// to his REST pose under the animated hips (the target), verlet points swing round it (her inertia, gravity, a little wind, capped offset, segment lengths), the
// root pinned; then each bone, top-down, turned so its segment points at the sim. WRIB.mode / swing as the ribbons. No cutting -- his mesh is weighted to them.
function clothBuild(sc, hairNames, sashNames, bodyCols, bodyArms, tune) {
  sc.updateMatrixWorld(true); let hips = null; const roots = [], cols = [], hairRoots = [], sashRoots = []; sc.traverse(o => { if (o.isBone && /Hips$/.test(o.name) && !hips) hips = o; if (/^cloth_base/.test(o.name)) roots.push(o); if (/^collider/i.test(o.name)) cols.push(o); if (o.isBone && hairNames && hairNames.includes(o.name)) hairRoots.push(o); if (o.isBone && sashNames && sashNames.includes(o.name)) sashRoots.push(o); });
  if (!hips || !(roots.length || hairRoots.length || sashRoots.length)) return null;
  const chains = roots.map(r => { if (!/(Spine\d?|Neck|Head)$/.test(r.parent && r.parent.name || '')) hips.attach(r); /* (CYANIDE ROBE) a chain hung off the chest / ears keeps its Spine2 / Head parent */  const bones = []; let b = r; while (b) { bones.push(b); b = b.children.find(c => c.isBone || /^cloth/.test(c.name)); } return { bones, restQ: bones.map(x => x.quaternion.clone()), restP: bones.map(x => x.position.clone()), p: null, o: null }; });
  for (const r of hairRoots) { const bones = []; let b = r; while (b) { bones.push(b); b = b.children.find(c => c.isBone); } if (bones.length > 1) chains.push({ bones, restQ: bones.map(x => x.quaternion.clone()), restP: bones.map(x => x.position.clone()), p: null, o: null, hair: 1 }); }
  for (const r of sashRoots) { const bones = []; let b = r; while (b) { bones.push(b); b = b.children.find(c => c.isBone && !sashNames.includes(c.name)); } /* (PINK II) a chain stops where another listed chain hangs off it (her buckle tails off the cloak's front edges) */ if (bones.length > 1) chains.push({ bones, restQ: bones.map(x => x.quaternion.clone()), restP: bones.map(x => x.position.clone()), p: null, o: null, sash: 1, name: r.name }); }
  const caps = []; for (const c of cols) { c.visible = false; c.traverse(o => { o.visible = false; }); const m = c.isMesh ? c : null, up = c.parent; if (!m || !up) continue; m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, h = bb.getSize(new THREE.Vector3()).multiplyScalar(.5), ctr = bb.getCenter(new THREE.Vector3());
    const ax = h.y >= h.x && h.y >= h.z ? 'y' : h.x >= h.z ? 'x' : 'z', r = ax === 'y' ? (h.x + h.z) / 2 : ax === 'x' ? (h.y + h.z) / 2 : (h.x + h.y) / 2, L = Math.max(0, h[ax] - r);
    const ea = ctr.clone(), eb = ctr.clone(); ea[ax] -= L; eb[ax] += L; m.updateMatrix(); caps.push({ bone: up, a: ea.applyMatrix4(m.matrix), b: eb.applyMatrix4(m.matrix), rLocal: r * m.scale.x, his: 1 }); }
  // the shins too (his colliders are thigh-only): radius measured from the cloth's own rest clearance in the tick
  const B = n => { let b = null; sc.traverse(o => { if (!b && o.isBone && o.name.endsWith(n)) b = o; }); return b; };
  for (const [a, b] of [['LeftLeg', 'LeftFoot'], ['RightLeg', 'RightFoot']]) { const A = B(a), Bb = B(b); if (A && Bb) caps.push({ bone: A, a: new THREE.Vector3(), b: Bb.position.clone(), rLocal: null }); }
  // the stretch metric's rest edges: triangles touching a vertex weighted to a cloth bone
  let sk = null; sc.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o; }); let edges = [];
  if (sk && roots.length) { const cb = new Set(chains.filter(c => !c.hair).flatMap(c => c.bones).map(b => sk.skeleton.bones.indexOf(b)).filter(i => i >= 0)), SI = sk.geometry.attributes.skinIndex, SW = sk.geometry.attributes.skinWeight, n = SI.count, on = new Uint8Array(n), W = [], v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { for (let j = 0; j < 4; j++) if (cb.has(SI.getComponent(i, j)) && SW.getComponent(i, j) > .05) on[i] = 1; }
    const idx = sk.geometry.index ? sk.geometry.index.array : []; const need = new Set(); for (let t = 0; t < idx.length; t += 3) if (on[idx[t]] || on[idx[t + 1]] || on[idx[t + 2]]) { need.add(idx[t]); need.add(idx[t + 1]); need.add(idx[t + 2]); }
    const wp = new Map(); for (const i of need) { sk.getVertexPosition(i, v); wp.set(i, v.clone().applyMatrix4(sk.matrixWorld)); }
    for (let t = 0; t < idx.length; t += 3) { if (!(on[idx[t]] || on[idx[t + 1]] || on[idx[t + 2]])) continue; for (let j = 0; j < 3; j++) { const a0 = idx[t + j], b0 = idx[t + (j + 1) % 3]; edges.push(a0, b0, wp.get(a0).distanceTo(wp.get(b0))); } } }
  const hcaps = hairNames && sk ? hairCaps(sc, sk, chains.filter(c => c.hair)) : [];
  const bcaps = sk ? bodyCaps(sc, sk, chains.filter(c => c.sash || (bodyCols && !c.hair)), bodyArms, tune && tune.pad) : [];
  { const sash = chains.filter(c => c.sash), byBone = new Map(); for (const c of sash) for (const b of c.bones) byBone.set(b, c);
    for (const c of sash) { let d = 0; for (let o = c.bones[0].parent; o; o = o.parent) if (byBone.has(o)) d++; c.depth = d; } // a chain hung off another is stepped after it
    /* (Colin, Dec 10 on BUG: 'the antennae bounce around weird, kind of glitchy') FEELERS: a sash chain rooted on the HEAD / neck (antennae, a feeler, an ear)
       is not cloth -- the hips' keep-side plane and the body colliders (built for a cloak / sash round the hips and legs) yanked BUG's antennae 53-82 deg
       off their modelled shape standing still, and the spring fought that every frame (the jitter). They swing free of the body (c.free) and get a FEELER
       spring (SASH.feel: a stiffer root, more damping, no hard caps snapping them). The new-hero rule: any head-rooted chain, no flag needed. */
    for (const c of sash) { for (let o = c.bones[0].parent; o; o = o.parent) if (o.isBone && /(Head|Neck)$/.test(o.name)) { c.free = true; break; } }
    for (const c of sash) { const m = /^(.+)_(\d+)_0$/.exec(c.name || ''); if (!m) continue; const nx = sash.find(x => x.name === m[1] + '_' + (+m[2] + 1) + '_0'); if (nx && nx.depth === c.depth) c.ring = nx; } } // ring links: cloak_0 - cloak_1 - ...
  return { hips, chains, caps, hcaps, bcaps, mesh: sk, edges, R: [], cloth: 1, tune: tune || null }; }
// (MOUSSA) BODY COLLIDERS FOR ANY CHAIN (generic: a row's sashChains always get them; def.bodyCols gives them to its cloth_* chains too): capsules that ride
// his Hips (Hips -> Spine), Spine, Spine1, Spine2 (-> Neck), both UpLegs (-> Leg) and Legs (-> Foot). Sized from his own SKIN at load (geometry, never a
// Box3): per chain and per joint, the body vertices bound mostly to that bone (no chain vertex counted) that lie on the joint's side of the axis (within
// ~37 deg of the joint's own direction off it) give the surface there (their 60th-percentile distance off the axis) + SASH.pad for the cloth's thickness;
// never more than that joint's own rest clearance (x .98), so his modelled hang is never inside a collider. ch.bc[cap][k] = joint k's radius (metres, world at
// load; stored in the bone's local scale). The tick pushes every joint (the root pinned) out of them, then out of the ground.
function bodyCaps(sc, sk, chs, arms, pad) { if (!chs.length) return []; pad = pad != null ? pad : SASH.pad;
  const B = n => { let b = null; sc.traverse(o => { if (!b && o.isBone && o.name.endsWith(n)) b = o; }); return b; }, bones = sk.skeleton.bones, chainSet = new Set(chs.flatMap(c => c.bones).map(b => bones.indexOf(b)));
  const SI = sk.geometry.attributes.skinIndex, SW = sk.geometry.attributes.skinWeight, v = new THREE.Vector3(), body = [], cdom = new Map(), ws = sc.getWorldScale(new THREE.Vector3()).x || 1;
  for (let i = 0; i < SI.count; i++) { let bi = -1, bw = 0, cv = false; for (let j = 0; j < 4; j++) { const w = SW.getComponent(i, j), k = SI.getComponent(i, j); if (w > .05 && chainSet.has(k)) cv = true; if (w > bw) { bw = w; bi = k; } }
    if (cv && chainSet.has(bi)) { const a = cdom.get(bi) || []; if (a.length < 800) { sk.getVertexPosition(i, v); a.push(v.clone().applyMatrix4(sk.matrixWorld)); } cdom.set(bi, a); continue; } /* the chain's own skin: its thickness toward the body (below) */
    if (cv) continue; sk.getVertexPosition(i, v); body.push(v.clone().applyMatrix4(sk.matrixWorld)); }
  // (PINK II) each collider measures the body skin NEAREST its own bone segment, not the skin WEIGHTED to it: her auto-rig left no vertex mostly on Spine /
  // Spine1 / Spine2 (her torso skin rides Hips, the shoulders and Head), so a weight-based pick found no torso at all. The head, neck, shoulders, arms and feet
  // compete for their own skin (so it is not counted as torso / leg) but get no collider unless asked (bodyArms).
  const SEGS = [['Hips', 'Spine'], ['Spine', 'Spine1'], ['Spine1', 'Spine2'], ['Spine2', 'Neck'], ['LeftUpLeg', 'LeftLeg'], ['RightUpLeg', 'RightLeg'], ['LeftLeg', 'LeftFoot'], ['RightLeg', 'RightFoot'], ['LeftArm', 'LeftForeArm'], ['RightArm', 'RightForeArm'], ['LeftForeArm', 'LeftHand'], ['RightForeArm', 'RightHand'],
    ['Neck', 'Head'], ['Head', 'HeadTop_End'], ['LeftShoulder', 'LeftArm'], ['RightShoulder', 'RightArm'], ['LeftHand', 'LeftHandMiddle1'], ['RightHand', 'RightHandMiddle1'], ['LeftFoot', 'LeftToeBase'], ['RightFoot', 'RightToeBase'], ['Hips', 'LeftUpLeg'], ['Hips', 'RightUpLeg']]
    .map(([x, y]) => { const A = B(x), M = B(y); return A && M ? { key: x + '>' + y, a: A.getWorldPosition(new THREE.Vector3()), b: M.getWorldPosition(new THREE.Vector3()) } : null; }).filter(Boolean);
  const own = new Map(SEGS.map(g => [g.key, []])), _sq = new THREE.Vector3();
  for (const p of body) { let bk = null, bd = 1e9; for (const g of SEGS) { const ab = _bcA.subVectors(g.b, g.a), u = Math.max(0, Math.min(1, _bcB.subVectors(p, g.a).dot(ab) / Math.max(1e-12, ab.lengthSq()))); const d = _sq.copy(g.a).addScaledVector(ab, u).distanceToSquared(p); if (d < bd) { bd = d; bk = g.key; } }
    const L = own.get(bk); if (L.length < 3000) L.push(p); }
  const near = (p, a, b, out) => { const ab = _bcA.subVectors(b, a), u = Math.max(0, Math.min(1, _bcB.subVectors(p, a).dot(ab) / Math.max(1e-9, ab.lengthSq()))); return out.copy(a).addScaledVector(ab, u); };
  const caps = [], cp = new THREE.Vector3(), d0 = new THREE.Vector3(), d1 = new THREE.Vector3();
  for (const [n, m] of [['Hips', 'Spine'], ['Spine', 'Spine1'], ['Spine1', 'Spine2'], ['Spine2', 'Neck'], ['LeftUpLeg', 'LeftLeg'], ['RightUpLeg', 'RightLeg'], ['LeftLeg', 'LeftFoot'], ['RightLeg', 'RightFoot'], ['LeftFoot', 'LeftToeBase'], ['RightFoot', 'RightToeBase']].concat(arms ? [['LeftArm', 'LeftForeArm'], ['RightArm', 'RightForeArm'], ['LeftForeArm', 'LeftHand'], ['RightForeArm', 'RightHand']] : [])) { /* (PINK II) def.bodyArms: the arms too (her arms hang INSIDE her cloak) */
    const A = B(n), M = B(m); if (!A || !M) continue; const a = A.getWorldPosition(new THREE.Vector3()), b = M.getWorldPosition(new THREE.Vector3()), vs = (own.get(n + '>' + m) || []).concat(n === 'Hips' ? own.get('Hips>LeftUpLeg') || [] : [], n === 'Hips' ? own.get('Hips>RightUpLeg') || [] : []); if (vs.length < 8) continue; /* the pelvis (Hips -> each UpLeg) is the hips' capsule */
    if (n === 'Hips') a.addScaledVector(_bcC.subVectors(a, b).normalize(), a.distanceTo(b) * .6); /* the hips' capsule reaches down over the butt / crotch */
    // the RADIAL PROFILE (his baggy cargo pants are not round: a round capsule that fits the side facing the sash at rest let the pocket side through once the
    // thigh turned mid-stride): around the bone axis, BC.ang angle bins x BC.seg sections along it, each the BC.pct percentile distance of that bone's skin
    // there; held in the bone's own frame (uL / vL), so it turns with the leg. bcR() reads it (bilinear) for any direction.
    const w = _bcC.subVectors(b, a).normalize().clone(), uu = Math.abs(w.y) < .9 ? new THREE.Vector3(0, 1, 0).cross(w).normalize() : new THREE.Vector3(1, 0, 0).cross(w).normalize(), vv = w.clone().cross(uu), NB = BC.ang * BC.seg, L = Array.from({ length: NB }, () => []);
    const bin = (p, out) => { const ab = _bcA.subVectors(b, a), t = Math.max(0, Math.min(1, _bcB.subVectors(p, a).dot(ab) / Math.max(1e-9, ab.lengthSq()))); out.copy(a).addScaledVector(ab, t); d0.subVectors(p, out); return [t, Math.atan2(d0.dot(vv), d0.dot(uu)), d0.length()]; };
    for (const p of vs) { const [t, an, dl] = bin(p, cp); L[Math.min(BC.seg - 1, Math.floor(t * BC.seg)) * BC.ang + Math.floor(((an + Math.PI) / (2 * Math.PI) * BC.ang)) % BC.ang].push(dl); }
    const pc = x => { x.sort((m, n) => m - n); return x[Math.min(x.length - 1, Math.floor(x.length * BC.pct))]; }, ringM = r => { const x = L.slice(r * BC.ang, r * BC.ang + BC.ang).flat(); return x.length ? pc(x) : null; }, allM = pc(L.flat());
    const s = A.getWorldScale(new THREE.Vector3()).x, toL = A.matrixWorld.clone().invert(), prof = new Float32Array(NB);
    for (let i = 0; i < NB; i++) { const r = Math.floor(i / BC.ang), j = i % BC.ang; let x = L[i].length >= 4 ? pc(L[i]) : null;
      if (x == null) { const nb = [L[r * BC.ang + (j + 1) % BC.ang], L[r * BC.ang + (j + BC.ang - 1) % BC.ang]].filter(q => q.length >= 4); x = nb.length ? Math.max(...nb.map(q => pc(q))) : ringM(r) != null ? ringM(r) : allM; }
      prof[i] = x / s; }
    const cap = { bone: A, a: a.clone().applyMatrix4(toL), b: b.clone().applyMatrix4(toL), uL: uu.clone().transformDirection(toL), vL: vv.clone().transformDirection(toL), prof, name: n, r: [] };
    for (const ch of chs) { const rr = ch.bones.map((jb, k) => { if (!k) return null; const p = jb.getWorldPosition(new THREE.Vector3()), [t, an, clr] = bin(p, cp);
        // the cloth's own thickness on the body side of its joint line: the joint's rest clearance minus that of the nearest sash vertex on the two segments
        // that meet at it (the mesh is wider / deeper than its bone line -- a joint held at the skin would still sink its inner face into the thigh)
        let vmin = clr; for (const sb of [ch.bones[k - 1], jb]) for (const q of cdom.get(bones.indexOf(sb)) || []) if (q.distanceTo(p) < .06 * ws) vmin = Math.min(vmin, near(q, a, b, d1).distanceTo(q)); /* (PINK II) only the cloth NEAR the joint: a cloak band is 40 deg wide, its far edge is not this joint's thickness */
        const base = bcR(cap, t, an) * s + pad * ws + Math.max(0, clr - vmin), slack = Math.max(0, base - clr * .98); // slack: his modelled hang is never inside
        return (base - slack) / s - bcR(cap, t, an); }); // the joint's OFFSET over the profile (bone-local units; may be < 0)
      (ch.bc = ch.bc || []).push(rr); cap.r.push(+((Math.max(...prof) + Math.max(...rr.filter(x => x != null))) * s / ws).toFixed(3)); }
    caps.push(cap); }
  // THE KEEP-SIDE PLANE (the belt sash slid back BETWEEN his thighs on a run: there the two thigh capsules push opposite ways and its width lay on both): the
  // plane through his Hips facing his forward (heel -> toe, flat); each joint stays on the side it is modelled on by at least SASH.side of its rest distance
  // from it (a joint within 3 cm of the plane is left free). ch.side = { n (Hips-local normal), d: [per joint signed keep distance, metres at load] }
  const hips = B('Hips'), ft = B('LeftFoot'), toe = B('LeftToeBase');
  if (hips) { const f = ft && toe ? toe.getWorldPosition(new THREE.Vector3()).sub(ft.getWorldPosition(new THREE.Vector3())) : new THREE.Vector3(0, 0, 1); f.y = 0; if (f.lengthSq() < 1e-8) f.set(0, 0, 1); f.normalize();
    const h0 = hips.getWorldPosition(new THREE.Vector3()), n = f.clone().transformDirection(hips.matrixWorld.clone().invert());
    for (const ch of chs) ch.side = { bone: hips, n, w0: ws, d: ch.bones.map((jb, k) => { const sd = jb.getWorldPosition(new THREE.Vector3()).sub(h0).dot(f); return k && Math.abs(sd) > .03 * ws ? sd * SASH.side : 0; }) }; }
  caps.dbg = [...own].map(([k, x]) => k + ':' + x.length).join(' ');
  return caps; }
const _bcA = new THREE.Vector3(), _bcB = new THREE.Vector3(), _bcC = new THREE.Vector3(), BC = { ang: 8, seg: 3, pct: .8 };
// a body collider's radius (bone-local units) at axis position t (0..1) and angle an (radians, about the axis from uL toward vL): bilinear in its profile
function bcR(c, t, an) { const fa = (an + Math.PI) / (2 * Math.PI) * BC.ang - .5, i0 = Math.floor(fa), wa = fa - i0, fs = Math.max(0, Math.min(BC.seg - 1, t * BC.seg - .5)), r0 = Math.floor(fs), r1 = Math.min(BC.seg - 1, r0 + 1), wr = fs - r0;
  const at = (r, i) => c.prof[r * BC.ang + ((i % BC.ang) + BC.ang) % BC.ang], ring = r => at(r, i0) * (1 - wa) + at(r, i0 + 1) * wa; return ring(r0) * (1 - wr) + ring(r1) * wr; }
// (PINK) THE HAIR'S COLLIDERS: capsules on her head (a sphere: Head -> HeadTop), neck, upper back (Spine2 -> Neck), chest (Spine1 -> Spine2), both shoulders
// (Shoulder -> Arm) and upper arms (Arm -> ForeArm). Each radius MEASURED at load from her own skin: the median distance from the capsule's axis of the body
// vertices bound mostly to that bone (no hair vertex counted), + HAIR.pad for the strands' thickness; never more than the hair's own rest clearance from it
// (from the 3rd joint down -- the roots sit on the scalp), so her modelled hang is never inside a collider.
function hairCaps(sc, sk, hch) {
  const B = n => { let b = null; sc.traverse(o => { if (!b && o.isBone && o.name.endsWith(n)) b = o; }); return b; }, bones = sk.skeleton.bones, hairSet = new Set(hch.flatMap(c => c.bones).map(b => bones.indexOf(b)));
  const SI = sk.geometry.attributes.skinIndex, SW = sk.geometry.attributes.skinWeight, v = new THREE.Vector3(), dom = new Map();
  for (let i = 0; i < SI.count; i++) { let bi = -1, bw = 0, hair = false; for (let j = 0; j < 4; j++) { const w = SW.getComponent(i, j), k = SI.getComponent(i, j); if (w > .05 && hairSet.has(k)) hair = true; if (w > bw) { bw = w; bi = k; } }
    if (hair || bw < .5) continue; const a = dom.get(bi) || []; if (a.length < 4000) { sk.getVertexPosition(i, v); a.push(v.clone().applyMatrix4(sk.matrixWorld)); } dom.set(bi, a); }
  const segD = (p, a, b) => { const ab = b.clone().sub(a), u = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / Math.max(1e-9, ab.lengthSq()))); return p.distanceTo(a.clone().addScaledVector(ab, u)); };
  const rest = hch.flatMap(c => c.bones.slice(2).map(b => b.getWorldPosition(new THREE.Vector3())));
  const out = [], ws = sc.getWorldScale(new THREE.Vector3()).x || 1;
  for (const [n, m, own] of [['Head', 'HeadTop_End', 'Head'], ['Neck', 'Head', 'Neck'], ['Spine2', 'Neck', 'Spine2'], ['Spine1', 'Spine2', 'Spine1'], ['LeftShoulder', 'LeftArm', 'LeftShoulder'], ['RightShoulder', 'RightArm', 'RightShoulder'], ['LeftArm', 'LeftForeArm', 'LeftArm'], ['RightArm', 'RightForeArm', 'RightArm']]) {
    const A = B(n), M = B(m), O = B(own); if (!A || !M || !O) continue; const a = A.getWorldPosition(new THREE.Vector3()), b = M.getWorldPosition(new THREE.Vector3());
    if (n === 'Head') { a.lerp(b, .45); b.copy(a); } /* the skull: one sphere, centred just under halfway up the head */
    const vs = dom.get(bones.indexOf(O)) || []; if (vs.length < 8) continue; const d = vs.map(p => segD(p, a, b)).sort((x, y) => x - y); let r = d[Math.floor(d.length * .5)] + HAIR.pad * ws;
    const clr = rest.reduce((mn, p) => Math.min(mn, segD(p, a, b)), 1e9); r = Math.min(r, clr * .98);
    const s = A.getWorldScale(new THREE.Vector3()).x, toL = A.matrixWorld.clone().invert(); out.push({ bone: A, a: a.applyMatrix4(toL), b: b.applyMatrix4(toL), rLocal: r / s, name: n, r: +(r / ws).toFixed(3) }); }
  return out; }
// (build 840, his: "I rigged her front cloth and her back cloth to be dynamic ... I don't see her cloth moving at all, neither the front nor the back, or on the
// home screen"). Measured: the chains WERE found (2, 13 bones), simulated every frame (title + game) and written to the skinned bones -- but the sim's offset
// was capped at WRIB.maxOffCloth = 3.5 cm at the hem (~5 deg on her ~35 cm panels: it rode the hips like a board), and it ran off the RIBBONS switch (STIFF / OFF
// froze it). Now its own: CLOTH.mode LIVE / OFF (santa.cloth), CLOTH.swing 0-2 (santa.clothswing); a softer spring to the rest shape (stiffer at the root), the
// hem's offset capped at CLOTH.cap of the chain's length, gravity + inertia in world space (she runs: it trails; jumps: it lags, floats on the fall); his thigh
// colliders + the shins keep it out of her legs. CLOTH.stat: chains / bones / the swing (deg, sim vs rest, max over the last readout) -- perf LOOK
const CLOTH = { mode: (() => { try { return localStorage.getItem('santa.cloth') === 'OFF' ? 'OFF' : 'LIVE'; } catch (e) { return 'LIVE'; } })(), swing: (() => { try { const v = parseFloat(localStorage.getItem('santa.clothswing')); return v >= 0 && v <= 2 ? v : 1; } catch (e) { return 1; } })(),
  k: 4.5, damp: 2.2, grav: 9.8, gk: .22, cap: .6, maxAng: 55, iters: 6, wind: .3, peak: 0, ringTol: 1.08, ringMin: .7 }; // maxAng: no segment more than this off its rest direction
// (PINK) THE HAIR: a hero's own named bone chains (def.hairChains, the chain ROOTS -- PINK's Hair_L_0 / Hair_R_0 under her Head, 0 = the root, 13 the tip) swung by the
// same verlet as the cloth, with its own numbers: more gravity, a softer pull to the modelled hang (HAIR.stiff), a wider swing, so it lags on head turns / runs and
// settles; kept out of her head / neck / shoulders / upper back / upper arms by measured capsules (hairCaps). Perf LOOK: HAIR SWING ON / OFF, HAIR STIFF %.
const HAIR = { mode: (() => { try { return localStorage.getItem('santa.hair') === 'OFF' ? 'OFF' : 'LIVE'; } catch (e) { return 'LIVE'; } })(), stiff: (() => { try { const v = parseFloat(localStorage.getItem('santa.hairstiff')); return v >= .25 && v <= 3 ? v : 1; } catch (e) { return 1; } })(),
  k: 3.2, damp: 2.6, grav: 9.8, gk: .55, cap: .85, maxAng: 70, iters: 6, wind: .25, pad: .012, peak: 0 };
// (MOUSSA) THE SASHES: a hero's own skinned joint chains (def.sashChains = the chain ROOTS) on the same verlet as the hair / cloth -- a spring per joint to the
// modelled hang (stiffer at the root), gravity, inertia from his motion (the sim lives in world space: he runs, it trails; he stops, it swings on), damping
// Math.exp(-damp * dt) (frame-rate independent) -- pushed out of his body by bodyCaps every step and out of the ground. Perf LOOK: SASH DYNAMICS ON / OFF
// (santa.sash), SASH COLLIDE ON / OFF (santa.sashcol), SASH STIFF % (santa.sashstiff, scales k), SASH DAMP (santa.sashdamp, the per-second damping rate).
const SASH = { mode: (() => { try { return localStorage.getItem('santa.sash') === 'OFF' ? 'OFF' : 'LIVE'; } catch (e) { return 'LIVE'; } })(), col: (() => { try { return localStorage.getItem('santa.sashcol') !== 'OFF'; } catch (e) { return true; } })(),
  stiff: (() => { try { const v = parseFloat(localStorage.getItem('santa.sashstiff')); return v >= .25 && v <= 3 ? v : 1; } catch (e) { return 1; } })(), damp: (() => { try { const v = parseFloat(localStorage.getItem('santa.sashdamp')); return v >= .5 && v <= 8 ? v : 2.4; } catch (e) { return 2.4; } })(),
  k: 3.6, grav: 9.8, gk: .5, cap: .7, maxAng: 70, iters: 6, wind: .2, pad: .01, ground: .01, side: .6, subStep: .035, subMax: 5, peak: 0, pen: 0 }; // pen: the deepest joint left inside a collider after the step (cm, perf readout)
/* per-hero cloth switches (def.clothSwitch: a key) -- HAVOC CLOTH: DYNAMIC / STATIC (santa.cloth.havoc) */
const HEROCLOTH = { havoc: (() => { try { return localStorage.getItem('santa.cloth.havoc') !== 'STATIC'; } catch (e) { return true; } })(), relic: (() => { try { return localStorage.getItem('santa.cloth.relic') !== 'STATIC'; } catch (e) { return true; } })() };
setTimeout(() => { if (typeof perfRow !== 'function') return; for (const k of Object.keys(HEROCLOTH)) { const b = document.createElement('button'), l = () => b.textContent = k.toUpperCase() + ' CLOTH: ' + (HEROCLOTH[k] ? 'DYNAMIC' : 'STATIC'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HEROCLOTH[k] = !HEROCLOTH[k]; try { localStorage.setItem('santa.cloth.' + k, HEROCLOTH[k] ? 'DYNAMIC' : 'STATIC'); } catch (er) {} l(); }); perfRow('LOOK', b); } if (window.JAX) window.JAX.HEROCLOTH = HEROCLOTH; }, 0);
const _clA = new THREE.Vector3(), _clB = new THREE.Vector3(), _clQ = new THREE.Quaternion(), _clP = new THREE.Quaternion(), _clC = new THREE.Vector3(), _clD = new THREE.Vector3(), _clE = new THREE.Vector3();
function clothTick(rec, dt) { const C = rec && rec.cloth; if (!C || !rec.scene.parent) return; dt = Math.min(.05, Math.max(1e-4, dt)); const sc = rec.scene, ws = sc.getWorldScale(new THREE.Vector3()).x || 1;
  for (const ch of C.chains) ch.bones.forEach((b, k) => { b.quaternion.copy(ch.restQ[k]); b.position.copy(ch.restP[k]); }); C.hips.updateMatrixWorld(true);
  const clothOn = CLOTH.mode === 'LIVE' && CLOTH.swing > 0, hairOn = HAIR.mode === 'LIVE', sashOn = SASH.mode === 'LIVE' && !(rec.def.clothSwitch && HEROCLOTH[rec.def.clothSwitch] === false), on = ch => ch.sash ? sashOn : ch.hair ? hairOn : clothOn;
  for (const ch of C.chains) if (!on(ch)) { ch.p = null; ch.dev = 0; }   // OFF: his modelled pose, riding the hips / head
  if (!C.chains.some(on)) return;
  const cw = c => ({ c, a: c.bone.localToWorld(c.a.clone()), b: c.bone.localToWorld(c.b.clone()), rs: c.bone.getWorldScale(new THREE.Vector3()).x });
  const caps = C.caps.map(cw), hcaps = (C.hcaps || []).map(cw), bcaps = SASH.col ? (C.bcaps || []).map(c => Object.assign(cw(c), { u: c.uL.clone().transformDirection(c.bone.matrixWorld), v: c.vL.clone().transformDirection(c.bone.matrixWorld) })) : [], t = performance.now() / 1000, gy = sc.getWorldPosition(_clC).y + SASH.ground * ws;
  for (const ch of C.chains) { if (!on(ch) || ch.sash) continue; const S = ch.sash, H = ch.hair || S, Pm = S ? SASH : ch.hair ? HAIR : CLOTH, sw = S ? 1 / SASH.stiff : H ? 1 / HAIR.stiff : CLOTH.swing, damp = Math.exp(-Pm.damp * dt), g = Pm.grav * dt * dt * ws * Pm.gk * (H ? 1 : sw), CP = S ? [] : H ? hcaps : caps;
    const N = ch.bones.length, T = ch.bones.map(b => b.getWorldPosition(new THREE.Vector3())), L = T.slice(1).map((p, k) => p.distanceTo(T[k]));
    if (!ch.p || ch.p[0].distanceTo(T[0]) > 1.5 * ws) { ch.p = T.map(p => p.clone()); ch.o = T.map(p => p.clone()); }
    ch.p[0].copy(T[0]); ch.o[0].copy(T[0]); const wind = Pm.wind * Math.min(1.5, sw) * ws * dt * dt, LL = L.reduce((x, y) => x + y, 0);
    for (let k = 1; k < N; k++) { const p = ch.p[k], o = ch.o[k]; _clA.subVectors(p, o).multiplyScalar(damp); o.copy(p); p.add(_clA); p.y -= g; p.lerp(T[k], 1 - Math.exp(-dt * Pm.k * (1.7 - k / (N - 1)) / Math.max(.25, sw)));
      p.x += wind * Math.sin(t * 1.7 + k); p.z += wind * .6 * Math.sin(t * 1.3 + k * .7);
      const mx = Pm.cap * Math.min(1, sw) * LL * k / (N - 1); _clA.subVectors(p, T[k]); if (_clA.length() > mx) p.copy(T[k]).addScaledVector(_clA.normalize(), mx); }
    for (let it = 0; it < Pm.iters; it++) {
      for (let k = 0; k < N - 1; k++) { const a = ch.p[k], b = ch.p[k + 1]; _clA.subVectors(b, a); const d = _clA.length() || 1e-6, f = (d - L[k]) / d; if (k === 0) b.addScaledVector(_clA, -f); else { a.addScaledVector(_clA, f * .5); b.addScaledVector(_clA, -f * .5); } }
      for (let k = H ? 2 : 1; k < N; k++) for (const Cp of CP) { const ab = _clB.subVectors(Cp.b, Cp.a), p = ch.p[k];
        if (Cp.c.rLocal == null) { let r = .2 / Cp.rs; for (const q of T.slice(1)) { const u = Math.max(0, Math.min(1, q.clone().sub(Cp.a).dot(ab) / ab.lengthSq())); r = Math.min(r, q.distanceTo(Cp.a.clone().addScaledVector(ab, u)) / Cp.rs); } Cp.c.rLocal = r * .85; }
        const u = Math.max(0, Math.min(1, p.clone().sub(Cp.a).dot(ab) / Math.max(1e-9, ab.lengthSq()))), cp = Cp.a.clone().addScaledVector(ab, u), d = p.distanceTo(cp), R = Cp.c.rLocal * Cp.rs;
        if (d < R && d > 1e-6) p.lerp(cp, 1 - R / d); } }
    { const amax = Pm.maxAng * Math.PI / 180; for (let k = 1; k < N; k++) { _clA.subVectors(T[k], T[k - 1]).normalize(); _clB.subVectors(ch.p[k], ch.p[k - 1]).normalize(); const an = Math.acos(Math.min(1, _clA.dot(_clB)));
      if (an > amax) { _clQ.setFromUnitVectors(_clA, _clB); _clP.identity().slerp(_clQ, amax / an); _clB.copy(_clA).applyQuaternion(_clP); ch.p[k].copy(ch.p[k - 1]).addScaledVector(_clB, L[k - 1]); } } } // the angle cap, root down
    if (H) for (let k = 2; k < N; k++) for (const Cp of CP) { const p = ch.p[k], ab = _clB.subVectors(Cp.b, Cp.a), u = Math.max(0, Math.min(1, _clC.subVectors(p, Cp.a).dot(ab) / Math.max(1e-9, ab.lengthSq())));
      _clC.copy(Cp.a).addScaledVector(ab, u); const d = p.distanceTo(_clC), R = Cp.c.rLocal * Cp.rs; if (d < R && d > 1e-6) p.lerp(_clC, 1 - R / d); } // (hair) the body wins last
    if (S) { const bc = ch.bc || [], sd = SASH.col && ch.side, sn = sd ? _clD.copy(sd.n).transformDirection(sd.bone.matrixWorld) : null, s0 = sd ? sd.bone.getWorldPosition(_clE) : null;
      for (let pass = 0; pass < 3; pass++) for (let k = 1; k < N; k++) { const p = ch.p[k]; // (sash) his body + the ground win last (three passes: a joint pushed out of one capsule into the next)
        if (sd && sd.d[k]) { const want = sd.d[k] * ws / sd.w0, cur = _clA.subVectors(p, s0).dot(sn); if (Math.sign(want) * (cur - want) < 0) p.addScaledVector(sn, want - cur); } // the keep-side plane
        for (let ci = 0; ci < bcaps.length; ci++) { const Cp = bcaps[ci], rr = bc[ci]; if (!rr || rr[k] == null) continue; const ab = _clB.subVectors(Cp.b, Cp.a), u = Math.max(0, Math.min(1, _clA.subVectors(p, Cp.a).dot(ab) / Math.max(1e-9, ab.lengthSq())));
          _clC.copy(Cp.a).addScaledVector(ab, u); _clA.subVectors(p, _clC); const d = _clA.length(), R = (bcR(Cp.c, u, Math.atan2(_clA.dot(Cp.v), _clA.dot(Cp.u))) + rr[k]) * Cp.rs; if (d < R) { if (pass) SASH.pen = Math.max(SASH.pen, (R - d) / ws * 100); if (d > 1e-6) p.lerp(_clC, 1 - R / d); } }
        if (p.y < gy) p.y = gy; } }
    { let m = 0; for (let k = 0; k < N - 1; k++) { _clA.subVectors(T[k + 1], T[k]).normalize(); _clB.subVectors(ch.p[k + 1], ch.p[k]).normalize(); m = Math.max(m, Math.acos(Math.min(1, _clA.dot(_clB)))); } ch.dev = m * 57.3; C.maxDeg = Math.max(C.maxDeg || 0, ch.dev); Pm.peak = Math.max(Pm.peak, ch.dev); } // the swing: sim vs rest, deg (perf readout)
    ch.Tt = T; ch.Lt = L; }
  /* (1491, Colin on CYANIDE ROBE: "not as bad but still not incredible") CLOTH RING (def.clothRing: the skirt panels' sides in order round her): her panels were
     separate chains with no tie between them -- a run opened them to 1.6x their rest spacing (gaps between the panels). Neighbouring panels now keep their
     spacing (CLOTH.ringTol of stretch, never closer than CLOTH.ringMin), then the segment lengths, then her colliders once more (they win) */
  const RG = rec.def.clothRing; if (RG && clothOn) { if (!C.ringCh || C.ringCh.length !== RG.length) C.ringCh = RG.map(sd => C.chains.find(c => !c.sash && !c.hair && c.bones[0].name === 'cloth_base_' + sd) || null);
    const R = C.ringCh; for (let it = 0; it < 3; it++) { for (let a = 0; a < R.length - 1; a++) { const A = R[a], Bc = R[a + 1]; if (!A || !Bc || !A.p || !Bc.p || !A.Tt || !Bc.Tt) continue; const N = Math.min(A.p.length, Bc.p.length);
        for (let k = 1; k < N; k++) { const r0 = A.Tt[k].distanceTo(Bc.Tt[k]); _clA.subVectors(Bc.p[k], A.p[k]); const d = _clA.length() || 1e-6; let ff = 0; if (d > r0 * CLOTH.ringTol) ff = (d - r0 * CLOTH.ringTol) / d; else if (d < r0 * CLOTH.ringMin) ff = (d - r0 * CLOTH.ringMin) / d; if (ff) { A.p[k].addScaledVector(_clA, ff * .5); Bc.p[k].addScaledVector(_clA, -ff * .5); } } }
      for (const ch of R) { if (!ch || !ch.p || !ch.Lt) continue; const N = ch.p.length; for (let k = 0; k < N - 1; k++) { const a = ch.p[k], b = ch.p[k + 1]; _clA.subVectors(b, a); const d = _clA.length() || 1e-6, f = (d - ch.Lt[k]) / d; if (k === 0) b.addScaledVector(_clA, -f); else { a.addScaledVector(_clA, f * .5); b.addScaledVector(_clA, -f * .5); } } } }
    for (const ch of R) { if (!ch || !ch.p) continue; for (let k = 1; k < ch.p.length; k++) for (const Cp of caps) { if (Cp.c.rLocal == null) continue; const p = ch.p[k], ab = _clB.subVectors(Cp.b, Cp.a), u = Math.max(0, Math.min(1, _clC.subVectors(p, Cp.a).dot(ab) / Math.max(1e-9, ab.lengthSq())));
        _clC.copy(Cp.a).addScaledVector(ab, u); const d = p.distanceTo(_clC), Rr = Cp.c.rLocal * Cp.rs; if (d < Rr && d > 1e-6) p.lerp(_clC, 1 - Rr / d); } } }
  // the bones onto the sim, top-down
  for (const ch of C.chains) { if (!on(ch) || ch.sash || !ch.p) continue; const N = ch.bones.length;
    for (let k = 0; k < N - 1; k++) { const b = ch.bones[k], c = ch.bones[k + 1]; b.updateMatrixWorld(true); const a0 = b.getWorldPosition(new THREE.Vector3()), c0 = c.getWorldPosition(new THREE.Vector3());
      _clA.subVectors(c0, a0).normalize(); _clB.subVectors(ch.p[k + 1], ch.p[k]).normalize(); _clQ.setFromUnitVectors(_clA, _clB);
      b.getWorldQuaternion(_clP); _clQ.multiply(_clP); b.parent.getWorldQuaternion(_clP); b.quaternion.copy(_clP.invert().multiply(_clQ)); b.updateMatrixWorld(true); } }
  if (sashOn && C.chains.some(c => c.sash)) sashTick(C, dt, ws, bcaps, t, gy); }
// (960 feedback, his: "the cloak looks STIFF, especially in flips -- it should flow and whip; her FEET GO THROUGH it in flips") THE SASH / CLOAK STEP -- the
// same verlet as the hair / cloth (a spring per joint to the animated hang, gravity, world-space inertia, damping Math.exp(-damp*h)), for every def.sashChains
// chain, plus what a cloak needs:
//  - SUBSTEPS: when the body moves fast (a flip turns her ~720 deg/s) the frame is cut into n steps (P.subStep of collider / target travel each, at most
//    P.subMax); the colliders and the targets are interpolated from last frame's pose to this one, so a foot cannot jump across a joint in one frame;
//  - checks at every joint, every segment's MIDPOINT and between NEIGHBOURING chains (ring links, cloak_0 .. cloak_8): a thin shin / foot cannot slip
//    between two joints or two chains; the ring links also hold the chains together like a sheet;
//  - per-hero tuning (def.chainTune: k, rootK / tipK = the spring's root -> tip profile, cap, maxAng, gk, rootTurn = how far the root bone follows its chain);
//    the perf SASH + CLOAK STIFF / DAMP scale every hero's values;
//  - a chain hung off another chain (her buckle tails off the cloak) is stepped after it, from its simulated parent.
const _skA = new THREE.Vector3(), _skB = new THREE.Vector3(), _skC = new THREE.Vector3(), _skD = new THREE.Vector3(), _skQ = new THREE.Quaternion(), _skI = new THREE.Quaternion();
function sashPush(p, Cp, off, out) { // out = the push that takes p out of collider Cp (radius profile + off, bone-local units); returns the depth (world)
  const ab = _skB.subVectors(Cp.b, Cp.a), u = Math.max(0, Math.min(1, _skA.subVectors(p, Cp.a).dot(ab) / Math.max(1e-9, ab.lengthSq())));
  _skC.copy(Cp.a).addScaledVector(ab, u); _skA.subVectors(p, _skC); const d = _skA.length(), R = (bcR(Cp.c, u, Math.atan2(_skA.dot(Cp.v), _skA.dot(Cp.u))) + off) * Cp.rs;
  if (d >= R) return 0; if (d > 1e-6) out.copy(_skA).multiplyScalar((R - d) / d); else out.set(0, (R - d), 0); return R - d; }
/* (FEELERS, Colin Dec 10 on BUG: 'the antennae bounce around weird, they look kind of glitchy' -- 'springy-but-smooth feelers: a little lag and a small
   overshoot that settles, no jitter'). Measured: on a run their tips reversed direction ~12x a second and sat pinned on the 35 deg cap: the cloak's verlet
   pulls each joint toward its hang by a position snap (k 9 x 2.2 = 63% of the gap per step at the root) and the next step reads that snap as velocity --
   an overshoot every two or three frames. A head-rooted chain (c.free) now runs a real DAMPED SPRING per joint toward its animated hang: angular frequency
   FEEL.w0 rad/s at the root down to FEEL.w1 at the tip, damping ratio FEEL.zeta (.7: a small overshoot that settles in a swing), damped against the
   hang's own velocity (a steady run carries them along; a start / stop / turn / landing makes them lag and swing), a little gravity sag (the hero's gk),
   semi-implicit, substepped so w x h stays under FEEL.wh (stable at any frame rate). The segment lengths + the angle cap still hold them (rarely touched).
   Perf LOOK: FEELERS: SPRING / OLD (santa.feel). */
/* (SELECT CALM, Colin Dec 10 on PINK II's cloak on the select / start screen: 'just jumping around, bouncing ... like a joint chain not damped enough').
   Measured on the select screen (standing still): one panel (cloak_1) folded ~90 deg at its first joint, swinging 74 <-> 103 deg frame to frame, the strap
   29 <-> 68 -- her title pose moves her ARMS through the cloak and the arm colliders (bodyArms, built for the game's runs / aims) shoved those joints from
   side to side every frame. On the select screen the arm colliders are off (the body, legs, ground still collide: her hands are out of it there) and the
   cloak is damped harder (SELCLOAK.damp per second: heavy, settles in well under a second). chainTune.selFree: none of the body colliders there (HAVOC's loincloth). In game: unchanged. Perf LOOK: CLOAK ON SELECT: CALM / OLD. */
const SELCLOAK = { on: (() => { try { return localStorage.getItem('santa.selcloak') !== 'OLD'; } catch (e) { return true; } })(), damp: 7 };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CLOAK ON SELECT: ' + (SELCLOAK.on ? 'CALM (no arm push, heavy damping)' : 'OLD'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SELCLOAK.on = !SELCLOAK.on; try { localStorage.setItem('santa.selcloak', SELCLOAK.on ? 'CALM' : 'OLD'); } catch (er) {} l(); }); perfRow('LOOK', b); if (window.JAX) window.JAX.SELCLOAK = SELCLOAK; }, 0);
const FEEL = { on: (() => { try { return localStorage.getItem('santa.feel') !== 'OLD'; } catch (e) { return true; } })(), w0: 50, w1: 28, zeta: .7, wh: .45 };   /* (measured on a run / turn / stop / jump vs w 30-11 z .5 and 40-20 z .6: the least jerk, tips 4-7 cm off the hang, a ~5% overshoot) */
const _feA = new THREE.Vector3(), _feB = new THREE.Vector3();
function feelStep(ch, T, h, dt, P) { const N = ch.bones.length; if (!ch.v || ch.v.length !== N) ch.v = ch.p.map(() => new THREE.Vector3());
  ch.p[0].copy(T[0]); ch.o[0].copy(T[0]);
  for (let k = 1; k < N; k++) { const p = ch.p[k], v = ch.v[k], q = k / (N - 1), w = FEEL.w0 + (FEEL.w1 - FEEL.w0) * q, c = 2 * FEEL.zeta * w;
    _feB.subVectors(ch.Tc[k], ch.Tp[k]).divideScalar(Math.max(1e-4, dt));   /* the hang's velocity this frame */
    _feA.subVectors(p, T[k]).multiplyScalar(-w * w).addScaledVector(_feB.sub(v), c); _feA.y -= 9.8 * P.gk;
    ch.o[k].copy(p); v.addScaledVector(_feA, h); p.addScaledVector(v, h); } }   /* o = the joint at the substep's start: feelSync turns the constrained move back into velocity */
function feelSync(G, h) { for (const ch of G) { if (!ch.free || !ch.v) continue; for (let k = 1; k < ch.p.length; k++) ch.v[k].subVectors(ch.p[k], ch.o[k]).divideScalar(h); } }   /* (the lengths / the angle cap moved the joints: their velocity follows, or each correction pumps energy back in -- the zig-zag) */
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'FEELERS (antennae): ' + (FEEL.on ? 'SPRING (smooth lag + small overshoot)' : 'OLD (cloak verlet)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FEEL.on = !FEEL.on; try { localStorage.setItem('santa.feel', FEEL.on ? 'SPRING' : 'OLD'); } catch (er) {} l(); }); perfRow('LOOK', b); if (window.JAX) window.JAX.FEEL = FEEL; }, 0);
function sashTick(C, dt, ws, bcaps, t, gy) {
  const T0 = C.tune || {}, P = { k: T0.k != null ? T0.k : SASH.k, rootK: T0.rootK != null ? T0.rootK : 1.7, tipK: T0.tipK != null ? T0.tipK : .7, cap: T0.cap != null ? T0.cap : SASH.cap, maxAng: T0.maxAng != null ? T0.maxAng : SASH.maxAng,
    gk: T0.gk != null ? T0.gk : SASH.gk, rootTurn: T0.rootTurn != null ? T0.rootTurn : 1, damp: SASH.damp * (T0.dampK || 1), iters: SASH.iters, subStep: SASH.subStep, subMax: SASH.subMax, ring: T0.ring != null ? T0.ring : .6, ringTol: T0.ringTol || 1.25, ringMin: T0.ringMin || .4, windK: T0.windK != null ? T0.windK : 1 }; /* (1488) ringTol / ringMin: the stretch / squash a neighbour link allows before it pulls (a heavy cloak: tight); windK: the wind's share */
  const sw = 1 / SASH.stiff, cur = bcaps.map(x => ({ a: x.a.clone(), b: x.b.clone(), u: x.u.clone(), v: x.v.clone() }));
  if (!C.bprev || C.bprev.length !== cur.length) C.bprev = cur.map(x => ({ a: x.a.clone(), b: x.b.clone(), u: x.u.clone(), v: x.v.clone() }));
  const groups = []; for (const ch of C.chains) if (ch.sash) (groups[ch.depth || 0] = groups[ch.depth || 0] || []).push(ch);
  let pen = 0;
  for (const G of groups) { if (!G) continue;
    // this frame's targets (the animated hang; a dependent chain's from its parent, already stepped)
    for (const ch of G) { ch.Tc = ch.bones.map(b => b.getWorldPosition(new THREE.Vector3())); ch.L = ch.Tc.slice(1).map((p, k) => p.distanceTo(ch.Tc[k]));
      if (!ch.p || ch.p[0].distanceTo(ch.Tc[0]) > 1.5 * ws) { ch.p = ch.Tc.map(p => p.clone()); ch.o = ch.Tc.map(p => p.clone()); ch.Tp = ch.Tc.map(p => p.clone()); ch.v = null; C.bprev = cur.map(x => ({ a: x.a.clone(), b: x.b.clone(), u: x.u.clone(), v: x.v.clone() })); }
      if (!ch.Tp) ch.Tp = ch.Tc.map(p => p.clone()); }
    let mv = 0; cur.forEach((x, i) => { mv = Math.max(mv, x.a.distanceTo(C.bprev[i].a), x.b.distanceTo(C.bprev[i].b)); }); for (const ch of G) ch.Tc.forEach((p, k) => { mv = Math.max(mv, p.distanceTo(ch.Tp[k])); });
    const selCalm = SELCLOAK.on && typeof selecting !== 'undefined' && selecting; if (selCalm) P.damp = Math.max(P.damp, SELCLOAK.damp);   /* (SELECT CALM) */
    const n = Math.max(1, Math.min(P.subMax + 3, Math.max(Math.ceil(mv / (P.subStep * ws)), G.some(c => c.free) && FEEL.on ? Math.ceil(FEEL.w0 * dt / FEEL.wh) : 1))), h = dt / n, damp = Math.exp(-P.damp * h), g = 9.8 * h * h * ws * P.gk; SASH.subs = Math.max(SASH.subs || 0, n);
    const caps = bcaps.map(x => ({ c: x.c, rs: x.rs, arm: /(Arm|Hand)$/.test(x.c.bone.name), a: new THREE.Vector3(), b: new THREE.Vector3(), u: new THREE.Vector3(), v: new THREE.Vector3() }));
    let lenPass = null, ringPass = null;
    for (let s = 1; s <= n; s++) { const f = s / n;
      caps.forEach((x, i) => { const A = C.bprev[i], B = cur[i]; x.a.lerpVectors(A.a, B.a, f); x.b.lerpVectors(A.b, B.b, f); x.u.lerpVectors(A.u, B.u, f).normalize(); x.v.lerpVectors(A.v, B.v, f).normalize(); });
      for (const ch of G) { const N = ch.bones.length, T = ch.T = ch.Tc.map((p, k) => p.clone().lerp(ch.Tp[k], 1 - f)), LL = ch.L.reduce((x, y) => x + y, 0), wind = SASH.wind * P.windK * ws * h * h;
        ch.p[0].copy(T[0]); ch.o[0].copy(T[0]);
        if (ch.free && FEEL.on) { feelStep(ch, T, h, dt, P); continue; }   /* (FEELERS) a damped spring, not the cloak's verlet */
        for (let k = 1; k < N; k++) { const p = ch.p[k], o = ch.o[k], q = k / (N - 1); _skA.subVectors(p, o).multiplyScalar(damp); o.copy(p); p.add(_skA); p.y -= g;
          p.lerp(T[k], 1 - Math.exp(-h * P.k * (P.rootK + (P.tipK - P.rootK) * q) / Math.max(.25, sw))); p.x += wind * Math.sin(t * 1.7 + k); p.z += wind * .6 * Math.sin(t * 1.3 + k * .7);
          const mx = P.cap * Math.min(1, sw) * LL * q; _skA.subVectors(p, T[k]); if (_skA.length() > mx) p.copy(T[k]).addScaledVector(_skA.normalize(), mx); } }
      for (let it = 0; it < Math.max(2, Math.ceil(P.iters / n)); it++) {
        for (const ch of G) { const N = ch.bones.length; for (let k = 0; k < N - 1; k++) { const a = ch.p[k], b = ch.p[k + 1]; _skA.subVectors(b, a); const d = _skA.length() || 1e-6, ff = (d - ch.L[k]) / d; if (k === 0) b.addScaledVector(_skA, -ff); else { a.addScaledVector(_skA, ff * .5); b.addScaledVector(_skA, -ff * .5); } } }
        // ring links: neighbouring chains keep (loosely) their rest spacing -- the cloak stays a sheet, it does not split round a leg
        lenPass = () => { for (const ch of G) { const N = ch.bones.length; for (let k = 0; k < N - 1; k++) { const a = ch.p[k], b = ch.p[k + 1]; _skA.subVectors(b, a); const d = _skA.length() || 1e-6, ff = (d - ch.L[k]) / d; if (k === 0) b.addScaledVector(_skA, -ff); else { a.addScaledVector(_skA, ff * .5); b.addScaledVector(_skA, -ff * .5); } } } };
        ringPass = () => { for (const ch of G) { const nx = ch.ring; if (!nx || !nx.p) continue; const N = Math.min(ch.bones.length, nx.bones.length); for (let k = 1; k < N; k++) { const a = ch.p[k], b = nx.p[k], r0 = ch.T[k].distanceTo(nx.T[k]);
            _skA.subVectors(b, a); const d = _skA.length() || 1e-6; let ff = 0; if (d > r0 * P.ringTol) ff = (d - r0 * P.ringTol) / d; else if (d < r0 * P.ringMin) ff = (d - r0 * P.ringMin) / d; if (ff) { a.addScaledVector(_skA, ff * .5 * P.ring); b.addScaledVector(_skA, -ff * .5 * P.ring); } } } };
        ringPass(); }
      // the angle cap, root down
      { const amax = P.maxAng * Math.PI / 180; for (const ch of G) for (let k = 1; k < ch.bones.length; k++) { _skA.subVectors(ch.T[k], ch.T[k - 1]).normalize(); _skB.subVectors(ch.p[k], ch.p[k - 1]).normalize(); const an = Math.acos(Math.max(-1, Math.min(1, _skA.dot(_skB))));
        if (an > amax) { _skQ.setFromUnitVectors(_skA, _skB); _skI.identity().slerp(_skQ, amax / an); _skB.copy(_skA).applyQuaternion(_skI); ch.p[k].copy(ch.p[k - 1]).addScaledVector(_skB, ch.L[k - 1]); } } }
      // the body wins: joints, segment midpoints, ring midpoints; the keep-side plane; the ground (two passes)
      const colPass = pass => { for (const ch of G) { const N = ch.bones.length, bc = (!ch.free && ch.bc) || [], sd = ch.free ? null : ch.side, sn = sd ? _clD.copy(sd.n).transformDirection(sd.bone.matrixWorld) : null, s0 = sd ? sd.bone.getWorldPosition(_clE) : null;
        for (let k = 1; k < N; k++) { const p = ch.p[k];
          if (sd && sd.d[k] && !T0.noSide) { const want = sd.d[k] * ws / sd.w0, c0 = _skA.subVectors(p, s0).dot(sn); if (Math.sign(want) * (c0 - want) < 0) p.addScaledVector(sn, want - c0); }
          for (let ci = 0; ci < caps.length; ci++) { const rr = bc[ci]; if (!rr || rr[k] == null || k < (T0.colFrom || 1)) continue; const Cp = caps[ci]; if (selCalm && (Cp.arm || T0.selFree)) continue;   /* (chainTune.colFrom: the joints above it -- at the belt -- ride their hang, never shoved by a thigh lifting through them) */
            let dp = sashPush(p, Cp, rr[k], _skD); if (dp) { p.add(_skD); if (pass) pen = Math.max(pen, dp); }
            const mid = _clA.addVectors(ch.p[k - 1], p).multiplyScalar(.5), ro = k > 1 && rr[k - 1] != null ? (rr[k - 1] + rr[k]) / 2 : rr[k]; dp = sashPush(mid, Cp, ro, _skD);
            if (dp) { if (k > 1) { ch.p[k - 1].add(_skD); p.add(_skD); } else p.addScaledVector(_skD, 2); }
            const nx = ch.ring; if (nx && nx.p && k < nx.bones.length && nx.bc && nx.bc[ci] && nx.bc[ci][k] != null) { const m2 = _clB.addVectors(nx.p[k], p).multiplyScalar(.5); dp = sashPush(m2, Cp, (rr[k] + nx.bc[ci][k]) / 2, _skD); if (dp) { p.add(_skD); nx.p[k].add(_skD); } } }
          if (p.y < gy) p.y = gy; } } };
      if (SASH.col) for (let pass = 0; pass < 2; pass++) colPass(pass);
      /* (1488) RING FINAL (a cloak, chainTune.ringFinal): the body's push above can open the sheet again (a leg between two chains) -- two more rounds of the
         neighbour links + the segment lengths, then the body once more (it still wins) */
      if (T0.ringFinal && ringPass) { for (let r = 0; r < 2; r++) { ringPass(); lenPass(); } if (SASH.col) colPass(1); }
      if (T0.capLast) { const amax = T0.capLast * Math.PI / 180; for (const ch of G) { if (T0.capOnly && !T0.capOnly.some(n => ch.bones[0].name.startsWith(n))) continue; for (let k = 1; k < ch.bones.length; k++) { _skA.subVectors(ch.T[k], ch.T[k - 1]).normalize(); _skB.subVectors(ch.p[k], ch.p[k - 1]).normalize(); const an = Math.acos(Math.max(-1, Math.min(1, _skA.dot(_skB))));
          if (an > amax) { _skQ.setFromUnitVectors(_skA, _skB); _skI.identity().slerp(_skQ, amax / an); _skB.copy(_skA).applyQuaternion(_skI); ch.p[k].copy(ch.p[k - 1]).addScaledVector(_skB, ch.L[k - 1]); } } } }   /* (chainTune.capLast, HAVOC) the fold cap once more AFTER the body: a whip / a knee through it never folds a segment past capLast deg (capOnly: the chains it applies to) */
      if (FEEL.on) feelSync(G, h); }
    for (const ch of G) { ch.Tp = ch.Tc.map(p => p.clone()); const N = ch.bones.length, T = ch.Tc;
      { let m = 0; for (let k = 0; k < N - 1; k++) { _skA.subVectors(T[k + 1], T[k]).normalize(); _skB.subVectors(ch.p[k + 1], ch.p[k]).normalize(); m = Math.max(m, Math.acos(Math.max(-1, Math.min(1, _skA.dot(_skB))))); } ch.dev = m * 57.3; SASH.peak = Math.max(SASH.peak, ch.dev); }
      // the bones onto the sim, top-down (the root bone only P.rootTurn of the way: a cloak's top edge moves a little, the swing grows down it)
      for (let k = 0; k < N - 1; k++) { const b = ch.bones[k], c = ch.bones[k + 1]; b.updateMatrixWorld(true); const a0 = b.getWorldPosition(_skA), c0 = c.getWorldPosition(_skB);
        _clA.subVectors(c0, a0).normalize(); _clB.subVectors(ch.p[k + 1], ch.p[k]).normalize(); _clQ.setFromUnitVectors(_clA, _clB); if (k === 0 && P.rootTurn < 1) _clQ.slerp(_skI.identity(), 1 - P.rootTurn);
        b.getWorldQuaternion(_clP); _clQ.multiply(_clP); b.parent.getWorldQuaternion(_clP); b.quaternion.copy(_clP.invert().multiply(_clQ)); b.updateMatrixWorld(true); } } }
  C.bprev = cur; SASH.pen = Math.max(SASH.pen, pen / ws * 100); }
const CLIPSLICE = { on: (() => { try { return localStorage.getItem('santa.clipslice') !== '0'; } catch (e) { return true; } })(), ms: 6 }; /* (938) one slice per FRAME on the title (setTimeout 0 ran many slices back to back inside one frame) */ function clipYield() { return selecting ? new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))) : new Promise(r => setTimeout(r, 0)); } // (902) the clip setup of a hero load, time-sliced (perf DEBUG: HERO LOAD SLICED)
const LOADP = {}; // one load per hero: the select screen's first pick, the background loads and a hero that borrows another's clips share it
const RECS = {};
// MIRRORED MELEE (build 169, his: "invert all the melee animations so she swings with her LEFT arm -- guns in the right, melee in the left"):
// the katana clips are retargeted from a right-handed swordswoman; each is MIRRORED once at load. Per frame (30 fps) the clip is played on a
// throw-away clone; every bone's WORLD rotation is taken relative to its rest (D = W * Wrest^-1), reflected across her centre plane (model x),
// and given to its mirror bone (Left <-> Right) on that bone's own rest: W'(p) = M(D) * Wrest(p); locals follow from the mirrored parents.
// The hips' path is reflected too. Rig-independent (works on any rest pose, whatever the bone axes). MIRROR.on = the switch.
const MIRROR = { on: true, fps: 30, test: n => n.startsWith('katana') };
const MELBODY = { mode: (() => { try { return localStorage.getItem('santa.melbody') === 'old' ? 'old' : 'clip'; } catch (e) { return 'clip'; } })(), dup: [] };
setTimeout(() => { if (window.JAX) window.JAX.melbody = MELBODY; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'MELEE BODY: ' + (MELBODY.mode === 'clip' ? 'CLIP (the swing clips as authored)' : 'OLD (duplicate spine tracks: chest bent, head back)') + ' -- reload'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MELBODY.mode = MELBODY.mode === 'clip' ? 'old' : 'clip'; try { localStorage.setItem('santa.melbody', MELBODY.mode); } catch (er) {} lb(); }); perfRow('PLAYER & MOVES', b); }, 0);
/* only the bones of a model (and what they hang from): a whole copy wrote his coat's pictures out as text for every mirrored clip, .8 s of the loading time */
function boneClone(o) { const c = o.isBone ? new THREE.Bone() : new THREE.Object3D(); c.name = o.name; c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); for (const k of o.children) { let b = k.isBone; if (!b) k.traverse(x => { if (x.isBone) b = true; }); if (b) c.add(boneClone(k)); } return c; }
async function mirrorClip(srcScene, clip) { let ts = performance.now(); /* (902) async: it yields every CLIPSLICE.ms of its frame-by-frame sampling */
  const sc = boneClone(srcScene), bones = []; sc.traverse(o => { if (o.isBone) bones.push(o); }); sc.position.set(0, 0, 0); sc.rotation.set(0, 0, 0); sc.scale.set(1, 1, 1);
  const byName = Object.fromEntries(bones.map(b => [b.name, b])), partner = b => byName[b.name.replace(/Left|Right/g, m => m === 'Left' ? 'Right' : 'Left')] || b;
  sc.updateMatrixWorld(true); const restW = new Map(bones.map(b => [b, b.getWorldQuaternion(new THREE.Quaternion())]));
  const mx = new THREE.AnimationMixer(sc), a = mx.clipAction(clip); a.play(); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true;
  const n = Math.max(2, Math.round(clip.duration * MIRROR.fps) + 1), times = new Float32Array(n), Q = new Map(bones.map(b => [b, new Float32Array(n * 4)]));
  const hips = bones.find(b => /Hips$/.test(b.name)), HP = new Float32Array(n * 3), M = q => q.set(q.x, -q.y, -q.z, q.w);
  const W = new Map(), _q = new THREE.Quaternion(), _d = new THREE.Quaternion(), _p = new THREE.Vector3(), inv = new THREE.Matrix4();
  for (let f = 0; f < n; f++) { if (CLIPSLICE.on && performance.now() - ts > CLIPSLICE.ms) { await clipYield(); ts = performance.now(); } const t = Math.min(clip.duration, f / MIRROR.fps); times[f] = t; mx.setTime(t); sc.updateMatrixWorld(true);
    for (const b of bones) W.set(b, b.getWorldQuaternion(new THREE.Quaternion()));
    // the mirrored world rotation of every bone
    const W2 = new Map(); for (const b of bones) { const src = partner(b); _d.copy(W.get(src)).multiply(_q.copy(restW.get(src)).invert()); M(_d); W2.set(b, _d.clone().multiply(restW.get(b))); }
    for (const b of bones) { const pw = b.parent && b.parent.isBone ? W2.get(b.parent) : b.parent.getWorldQuaternion(new THREE.Quaternion()); _q.copy(pw).invert().multiply(W2.get(b)); _q.toArray(Q.get(b), f * 4); }
    if (hips) { hips.getWorldPosition(_p); _p.x = -_p.x; inv.copy(hips.parent.matrixWorld).invert(); _p.applyMatrix4(inv); _p.toArray(HP, f * 3); } }
  mx.stopAllAction(); mx.uncacheRoot(sc);
  const had = new Set(clip.tracks.map(t => t.name.split('.')[0])), tracks = [];
  /* (1649, Colin: "her head seems to be cocked back as if she's riding in a jet, and sometimes her body kind of contorts weird" -- every mirrored clip = the katana swings).
     A hero whose scene holds TWO bones of one name (a second skeleton: an outfit / attachment rig) got TWO tracks of that name here (measured on CYAN: 2 x mixamorig_Spine2
     .quaternion, one from each copy, 46-79 deg apart). At runtime both bind to her one Spine2 and the mixer BLENDS them -> the chest bent off the clip, the head tipped
     back with it. MELEE BODY: CLIP (default) = one track per bone name, the FIRST in traversal (the bone the runtime mixer binds to); OLD = as before. */
  const seen = new Set(), dedupe = MELBODY.mode === 'clip';
  for (const b of bones) if (had.has(b.name) || had.has(partner(b).name)) { if (dedupe) { if (seen.has(b.name)) continue; seen.add(b.name); } tracks.push(new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, Q.get(b))); }
  if (hips && clip.tracks.some(t => t.name === hips.name + '.position')) tracks.push(new THREE.VectorKeyframeTrack(hips.name + '.position', times, HP));
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}
// (build 145) the loading screen's bar follows every file the game loads (THREE's default manager carries the GLTF / texture loads)
THREE.DefaultLoadingManager.onProgress = (url, n, total) => { window.LOADP = Math.max(window.LOADP || 0, .28 + .72 * n / Math.max(1, total)); };
const draco = new DRACOLoader().setDecoderPath('./vendor/draco/');
const gltfLoader = new GLTFLoader().setDRACOLoader(draco);
/* (1508, crash prevention step 1) KTX2 / BASIS TEXTURES: a model with a KTX2 copy (tools/ktx2conv.mjs -> <name>.k2.glb, vendor/ktx2/list.js) loads that copy: its
   textures transcode to the GPU's own compressed format (ASTC / ETC2 on a phone: a quarter of RGBA's bytes, with mips) instead of raw RGBA. The originals stay
   (OLD; desktop by default). The transcoder is vendored (vendor/ktx2/basis, three r180's), no CDN. Perf LOOK: TEXTURES KTX2 / OLD (santa.texfmt, next load). */
const TEXFMT = { ktx2: (() => { try { return localStorage.getItem('santa.texfmt') === 'KTX2'; } catch (e) { return false; } })(), /* default OLD until the look check: KTX2 by hand (perf LOOK) */ set: new Set(KTX2LIST), n: 0, fmt: '' };
const ktx2L = new KTX2Loader().setTranscoderPath(new URL('./vendor/ktx2/basis/', location.href).href); try { ktx2L.detectSupport(renderer); } catch (e) { console.warn('[ktx2] support', e); TEXFMT.ktx2 = false; }
gltfLoader.setKTX2Loader(ktx2L);
{ const ld0 = gltfLoader.load.bind(gltfLoader); gltfLoader.load = function (url, ...rest) { if (TEXFMT.ktx2) { const u = String(url).split('?')[0].replace(/^\.\//, ''); if (TEXFMT.set.has(u)) { url = String(url).replace(/\.glb(\?|$)/, '.k2.glb$1'); TEXFMT.n++; } } return ld0(url, ...rest); }; }
// CONTEXT RESTORE (00 CTXL): the listeners + the re-decode. GLB textures: each GLB that still has live textures is parsed again (a fresh loader, the browser's
// cache), its textures fetched by glTF index and their images put into the old textures (clones share the Source, so they follow); loader textures whose image
// is not a plain <img> (bitmaps, canvases) are fetched again by url. One source at a time. Then the environment lighting, then the hero probe.
/* (1438, his 1437 DEATH SPIRAL: lost at ~170-227 MB, every restore re-uploaded everything at FULL size -- bigger than before -- lost again, then iOS killed the
   tab) ON A CONTEXT LOSS: the texture cap drops BEFORE the restore re-uploads (three resizes to capabilities.maxTextureSize at upload): 512 on the first
   loss, 256 from the second; MEMSAFE goes LOW for the rest of the session; the next 3 boots start in LOW (santa.lowruns). Chip: MEMORY SAFE MODE. */
renderer.domElement.addEventListener('webglcontextlost', () => { try { const n = CTXL.lost + 1, cap = n >= 2 ? 256 : 512; MEMSAFE.low = true; MEMSAFE.why = 'after GPU loss ' + n; MEMSAFE.cap = Math.min(MEMSAFE.cap || cap, cap);
  renderer.capabilities.maxTextureSize = Math.min(renderer.capabilities.maxTextureSize, MEMSAFE.cap); localStorage.setItem('santa.lowruns', '3'); } catch (e) {} });
renderer.domElement.addEventListener('webglcontextlost', e => { try { GMEM.m.clear(); } catch (er) {} /* (1277, his MB 287 -> 455 -> 500 after a restore) the lost context's textures never get deleteTexture: they stayed counted */ try { _progsAt = null; PLOAD.fade = 0; } catch (er) {} /* '+N in play' rebased: the restore rebuilds every program */ CTXL.lost++; CTXL.at.push(Math.round(performance.now() / 1000)); try { const i = renderer.info; let mb = 0; if (typeof GMEM !== 'undefined') for (const v of GMEM.m.values()) mb += v.b; CTXL.why = (selecting ? 'title' : 'play') + ' t' + Math.round(performance.now() / 1000) + ' tex ' + i.memory.textures + ' (' + Math.round(mb / 1048576) + ' MB) geo ' + i.memory.geometries + ' progs ' + (i.programs ? i.programs.length : '?') + ' draws ' + i.render.calls; } catch (er) {} console.warn('[ctx] WebGL CONTEXT LOST', CTXL.lost); });
/* (1414, his 1412 bike freeze: "spike 3191 ms = lookRender ... +126 compiles" right after RESTORING GRAPHICS -- with Bullets and ws in the same frame, so a
   PLAY frame) the staged restore started 300 ms after the context came back, and in between play kept drawing: the first frame compiled every program at
   once. Now the hold + no-draw start the moment it is restored; ctxReload takes the hold over. Perf PERFORMANCE: RESTORE HOLDS AT ONCE (santa.ctxnow). */
CTXL.now = (() => { try { return localStorage.getItem('santa.ctxnow') !== '0'; } catch (e) { return true; } })(); /* (1471) out of MEMORY TRICKS: it frees nothing -- it only stops play frames drawing (and compiling everything in view at once) in the 300 ms before the restore takes over */ CTXL.pend = false;
renderer.domElement.addEventListener('webglcontextrestored', () => { /* (1438) three REBUILDS its capabilities on a restore (maxTextureSize back to the GPU's 8192): the cap again, first, or every re-upload is full size -- measured 207 -> 216 -> 232 MB over two losses */ try { if (MEMSAFE.cap) renderer.capabilities.maxTextureSize = Math.min(renderer.capabilities.maxTextureSize, MEMSAFE.cap); } catch (e) {} CTXL.restored++; console.warn('[ctx] restored: re-decoding textures');
  try { if (CTXL.now && !selecting && typeof WARMUP !== 'undefined' && !WARMUP.hold) { CTXL.pend = true; WARMUP.hold = true; WARMUP.noDraw = true; } } catch (e) {}
  setTimeout(() => ctxReload(true), 300); });
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'RESTORE HOLDS AT ONCE: ' + (CTXL.now ? 'ON (no frame drawn before the staged restore)' : 'OFF (300 ms of play frames first)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CTXL.now = !CTXL.now; lb(); try { localStorage.setItem('santa.ctxnow', CTXL.now ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
const RSTL = { on: (() => { try { return localStorage.getItem('santa.rstl') !== '0'; } catch (e) { return true; } })(), r: 60, last: 0 };
const _rsB = new THREE.Box3(), _rsF = new THREE.Frustum(), _rsM = new THREE.Matrix4();
function rstlNear() { camera.updateMatrixWorld(); _rsF.setFromProjectionMatrix(_rsM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const C = camera.position, out = [GFROOT];
  for (const o of scene.children) { if (o === GFROOT || !o.visible || o.isLight) continue; _rsB.setFromObject(o); if (_rsB.isEmpty()) continue; const d = _rsB.distanceToPoint(C);
    if (d < 12 || (d < RSTL.r && _rsF.intersectsBox(_rsB))) out.push(o); } return out; }
/* (1547, his 1538 crash: restore into LOW, then a fight; the stress storm's slow frames after a restore were first-draw compiles, 2-7 a frame) RESTORE BACKGROUND
   COMPILE: once the restore's hold ends, every remaining material in the play scene -- hidden pools too (debris, pickups, enemy parts) -- compiles in the
   background, RSTB.ms4 ms a frame (cache hits are ~free; at most one real compile runs past it), for the path play draws with (the look's target when the look is on). Pre-warm only: nothing is freed. Stops if the GPU
   is lost again. Perf PERFORMANCE: RESTORE BACKGROUND COMPILE (santa.rstb). */
const RSTB = { on: (() => { try { return localStorage.getItem('santa.rstb') !== '0'; } catch (e) { return true; } })(), ms4: 4, n: 2, cap: (() => { try { return +(localStorage.getItem('santa.rstbcap') || 170); } catch (e) { return 170; } })(), capped: 0, gen: 0, todo: 0, done: 0, ms: 0 };
function rstbStart() { if (!RSTB.on) return; const gen = ++RSTB.gen, seen = new Set(), L = [];
  scene.traverse(o => { if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return; for (const m of o.material ? [].concat(o.material) : []) { if (!m) continue;
    const k = m.uuid + (o.isSkinnedMesh ? 's' : '') + (o.isInstancedMesh ? 'i' : '') + (o.isBatchedMesh ? 'b' : ''); if (seen.has(k)) continue; seen.add(k); L.push(o); break; } });
  /* (1601, his 1600 death: 71 s after a GPU-loss restore with PROGRAMS 418 -- this background pass refilled the whole set on a phone that had just lost its GPU;
     measured headless: 121 -> 238 with it, 115 -> 135 without, over a minute of RPG) NEAREST FIRST, and it stops at RSTB.cap programs in total (170: headroom under the stress gate's 200 for what first shows later) */
  const C = camera.position, _w = new THREE.Vector3(); for (const o of L) { try { o._rsd = o.getWorldPosition(_w).distanceToSquared(C); } catch (e) { o._rsd = 1e12; } } L.sort((a, b) => a._rsd - b._rsd);
  RSTB.todo = L.length; RSTB.done = 0; RSTB.ms = 0; RSTB.capped = 0; let i = 0;
  const step = () => { if (gen !== RSTB.gen || !RSTB.on || renderer.getContext().isContextLost()) return; if (typeof WARMUP !== 'undefined' && WARMUP.hold) { requestAnimationFrame(step); return; }
    if (renderer.info.programs.length >= RSTB.cap) { RSTB.capped = 1; return; } const t0 = performance.now(); for (; i < L.length && performance.now() - t0 < RSTB.ms4 && renderer.info.programs.length < RSTB.cap; i++) { const o = L[i]; if (!o.parent) continue; const was = o.visible; o.visible = true;
      try { if (KL.on) { const pv = renderer.getRenderTarget(); if (!WARMUP.rt) WARMUP.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); renderer.setRenderTarget(WARMUP.rt); try { renderer.compile(o, camera, scene); } finally { renderer.setRenderTarget(pv); } } else renderer.compile(o, camera, scene); } catch (e) {}
      o.visible = was; RSTB.done++; }
    RSTB.ms += performance.now() - t0; if (i < L.length) requestAnimationFrame(step); };
  requestAnimationFrame(step); }
setTimeout(() => { if (window.JAX) window.JAX.RSTB = RSTB; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'RESTORE BACKGROUND COMPILE: ' + (RSTB.on ? 'ON (after a GPU restore, nearest first, ' + RSTB.ms4 + ' ms a frame, up to ' + RSTB.cap + ' programs' + (RSTB.capped ? ' -- CAPPED' : '') + (RSTB.todo ? '; last ' + RSTB.done + '/' + RSTB.todo + ' in ' + Math.round(RSTB.ms) + ' ms' : '') + ')' : 'OFF (the rest compiles when it first shows)'); lb(); setInterval(lb, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RSTB.on = !RSTB.on; lb(); try { localStorage.setItem('santa.rstb', RSTB.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
async function ctxReload(fromLoss) { if (fromLoss && CTXL.calm > 0) { try { bbStep('restore: calm'); } catch (e) {} await new Promise(r => setTimeout(r, CTXL.calm * 1000)); } /* (1993, his 1992 death the instant the restore began: an 8.4 MB PMREM on the first frame after the loss, while iOS may still hold the dead context's memory) a calm wait before the restore allocates anything; perf santa.ctxcalm */
  for (const f of CTXL.envRebuild) try { f(); } catch (e) {} /* the environment lighting FIRST (a render target: lost on every restore; without it she is lit by the sun alone -- black in shade) */
  /* (1307, his: after a restore one 967 ms frame -- lookRender + 165 compiles / uploads at once -- and the hero black until a later restore) after a LOSS
     the game holds (no draw, no input, no damage, bots hold fire, a 'RESTORING GRAPHICS' line) while every texture re-uploads a few ms a frame -- HER maps
     first -- and the programs recompile in slices (the play loader's own staggered steps), then play resumes: no single giant frame right after a restore. */
  if (CTXL.pend && !(fromLoss && !selecting)) { CTXL.pend = false; WARMUP.hold = false; WARMUP.noDraw = false; } /* (1414) the early hold, when the staged path won't run */
  if (fromLoss && !selecting && typeof WARMUP !== 'undefined' && (!WARMUP.hold || CTXL.pend)) { CTXL.pend = false; const el = document.createElement('div'); el.textContent = 'RESTORING GRAPHICS…';
    el.style.cssText = 'position:fixed;left:0;right:0;top:45%;text-align:center;font:700 16px monospace;color:#9ff;z-index:99;pointer-events:none;text-shadow:0 0 6px #000';
    document.body.appendChild(el); WARMUP.hold = true; WARMUP.noDraw = true; const t0 = performance.now(); try { bbStep('restore after GPU loss'); } catch (e) {} /* (1474) the black box's step (was the last LOADER step: 'room heroes', stale) */
    try { const her = []; if (model) model.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) if (m) for (const k in m) if (m[k] && m[k].isTexture && m[k].image) her.push(m[k]); });
      await wuEach(her, t => renderer.initTexture(t));
      /* the PLAY scene's textures only (1321: wuTextures also took the title stage's -- 167 -> 205 MB after his restore) */
      const T = new Set(); scene.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) { if (!m) continue; for (const k in m) { const t = m[k]; if (t && t.isTexture) T.add(t); } if (m.uniforms) for (const u in m.uniforms) { const v = m.uniforms[u] && m.uniforms[u].value; if (v && v.isTexture) T.add(v); } } });
      CTXL.sceneT = T; const todo = [...T].filter(t => !t.isRenderTargetTexture && (t.image || t.isDataTexture)); CTXL.staged = todo.length; await wuEach(todo, t => renderer.initTexture(t));
      /* both program variants per top-level object, sliced: the canvas one AND the look path's render-target one (linear, no tone map) -- 1307's
         restore compiled only the first and still made ~150 programs in its first real frame */
      if (!WARMUP.rt) WARMUP.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
      /* (1471, his 1469 crashes: after a loss the restore compiled ~480 programs -- the staged pass + warmAll (everything shown, un-culled, real renders): one
         14.8 s frame headless, and what it missed compiled in play in 100+-program frames, right before the SECOND loss) RESTORE LIGHT: only what is NEAR + VISIBLE
         (top-level sets within RSTL.r m of the camera, in view or round her) plus her + the held gun are compiled, a slice per frame under the hold, for the path
         play draws with (the look's target when the look is on); no warmAll. Everything else compiles when it first shows. Perf PERFORMANCE: RESTORE LIGHT (santa.rstl). */
      if (RSTL.on) { const near = rstlNear(); RSTL.last = near.length; await wuEach(near, o => { if (KL.on) { const pv = renderer.getRenderTarget(); renderer.setRenderTarget(WARMUP.rt); try { renderer.compile(o, camera, scene); } finally { renderer.setRenderTarget(pv); } } else renderer.compile(o, camera, scene); }); }
      else await wuEach([...scene.children], o => { renderer.compile(o, camera, scene); const pv = renderer.getRenderTarget(); renderer.setRenderTarget(WARMUP.rt); try { renderer.compile(o, camera, scene); } finally { renderer.setRenderTarget(pv); } });
      /* (1321: lookRender 1460 ms = +8 compiles on the first ride after a restore) compile() makes no SHADOW-DEPTH programs -- only a real render does: one, into
         the 4 x 4 target, behind the hold (the shadow pass runs whatever the target) */
      /* (1322, his HMG pickup: +6 MeshDepthMaterial programs, 3.5 s, after the restore) the 4 x 4 render only drew what was visible: hidden guns, pickups,
         later spawns never got their shadow-depth programs. The play loader's own warmAll (everything shown + un-culled, real renders, the debris / rain /
         rocket / grenade pools, the render-target variants) runs here instead, behind the hold */
      await wuFrame(); try { renderer.shadowMap.needsUpdate = true; if (!RSTL.on) warmAll(); } catch (e) { console.warn('[ctx] warmAll', e); } } catch (e) { console.warn('[ctx] staged restore', e); }
    finally { WARMUP.noDraw = false;
      /* (1322: the first real frame after the hold still compiled ~160 programs -- the look path's own targets) as the play loader does: ~1.5 s of REAL frames
         under the cover (still held: no input, no damage) before play resumes */
      try { await new Promise(r => setTimeout(r, 1500)); } catch (e) {} WARMUP.hold = false; el.remove(); try { bbStep(''); } catch (e) {} CTXL.holdMs = Math.round(performance.now() - t0); if (RSTL.on) try { rstbStart(); } catch (e) { console.warn('[rstb]', e); } setTimeout(() => { try { _progsAt = null; PLOAD.fade = renderer.info.programs.length; } catch (e) {} }, 3000); /* '+N in play' re-based once the restore's own compiles are done */ } }
  const live = k => (CTXL.reg.get(k) || []).map(w => w.deref()).filter(Boolean);
  const byUrl = new Map(); for (const t of live('glb')) { const g = t.userData.gsrc; if (!g || t.isCompressedTexture) continue; /* (1508) KTX2: three re-uploads its kept mips by itself */ let L = byUrl.get(g[0]); if (!L) byUrl.set(g[0], L = []); L.push(t); }
  const GL = new GLTFLoader().setDRACOLoader(draco).setKTX2Loader(ktx2L);
  const herT = new Set(); try { if (model) model.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) if (m) for (const k in m) if (m[k] && m[k].isTexture) herT.add(m[k]); }); } catch (e) {}
  /* HER model's GLB first, then every GLB with a texture in the PLAY scene (the jetpack, the guns, the props in view), the rest last; after a LOSS the rest is
     skipped (1322: re-decoding + uploading textures nothing draws grew the set 179 -> 221 MB) -- they re-decode when RELOAD TEXTURES / the probe asks */
  const inScene = new Set(); try { scene.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) if (m) { for (const k in m) if (m[k] && m[k].isTexture) inScene.add(m[k]); if (m.uniforms) for (const u in m.uniforms) { const v = m.uniforms[u] && m.uniforms[u].value; if (v && v.isTexture) inScene.add(v); } } }); } catch (e) {}
  const rank = L => L.some(t => herT.has(t)) ? 2 : L.some(t => inScene.has(t)) ? 1 : 0;
  /* (1389, his loss -> RESTORING -> back to the start screen = the tab killed DURING the restore) after a LOSS only textures whose image can come back empty
     (an ImageBitmap / a canvas: the GPU-backed ones) re-decode; a GLB <img> (WebKit, its blob kept since 1276) re-uploads by itself -- re-parsing its whole GLB
     at the worst memory moment was what the restore cost most */
  if (fromLoss) for (const [u, L] of byUrl) { const need = L.filter(t => !(typeof HTMLImageElement !== 'undefined' && t.image instanceof HTMLImageElement)); if (need.length) byUrl.set(u, need); else byUrl.delete(u); }
  const urls = [...byUrl].filter(([, L]) => !fromLoss || rank(L) > 0).sort((a, b) => rank(b[1]) - rank(a[1]));
  for (const [url, list] of urls) { try { const g = await GL.loadAsync(url), P = g.parser, done = new Map();
      for (const t of list) { if (t.userData.retired) continue; /* a pre-shrink original the materials no longer hold */ const ti = t.userData.gsrc[1]; let nt = done.get(ti); if (nt === undefined) { try { nt = await P.getDependency('texture', ti); } catch (e) { nt = null; } done.set(ti, nt); }
        if (!nt || !nt.image) { CTXL.failed++; continue; } let im = nt.image; const sz = t.userData.shrunk;
        /* (1277, his MB jumped after a restore) a SHRUNK texture gets its pixels back at its shrunk size (the phone caps hold), not the full decode */
        if (sz && typeof createImageBitmap === 'function') { try { im = await createImageBitmap(im, { resizeWidth: sz[2], resizeHeight: sz[3], resizeQuality: 'high', premultiplyAlpha: 'none', imageOrientation: 'none' }); } catch (e) { im = nt.image; } }
        t.image = im; t.needsUpdate = true; CTXL.reloaded++; if (fromLoss && inScene.has(t)) { try { renderer.initTexture(t); } catch (e) {} if (performance.now() - (CTXL.sliceT || 0) > 8) { await wuFrame(); CTXL.sliceT = performance.now(); } } } }   /* (1321) uploaded one by one, a few ms a frame -- not all in the next frame (+157 uploads in one 10 s headless frame) */ catch (e) { CTXL.failed += list.length; console.warn('[ctx] reload failed', url); } }
  const byU = new Map(); for (const t of live('url')) { const im = t.image; if (!t.userData.turl || (typeof HTMLImageElement !== 'undefined' && im instanceof HTMLImageElement)) continue; let L = byU.get(t.userData.turl); if (!L) byU.set(t.userData.turl, L = []); L.push(t); }
  for (const [url, list] of byU) await new Promise(res => new THREE.ImageLoader().load(url, async im => { for (const t of list) { const ow = t.image && t.image.width, oh = t.image && t.image.height;
      /* (1277) a loader texture that had been made smaller (FX half sheets, the phone sky) keeps its smaller size: the fresh image is resized to it */
      /* (1300, his 'all the sprites are upside down': a flipY (loader) texture turned into a pre-flipped bitmap + flipY false -- WebKit's bitmap orientation
         did not match) a flipY texture never becomes a bitmap: the fresh <img> goes in as it is, flipY kept */
      if (!t.flipY && ow > 1 && im.width > ow && typeof createImageBitmap === 'function') { try { const bm = await createImageBitmap(im, { resizeWidth: ow, resizeHeight: oh, resizeQuality: 'high', premultiplyAlpha: 'none', imageOrientation: t.flipY ? 'flipY' : 'none' }); t.image = bm; t.flipY = false; t.needsUpdate = true; CTXL.reloaded++; continue; } catch (e) {} }
      /* a flipY texture that had been made smaller (the FX half sheets) gets a canvas copy at its smaller size (orientation untouched), probed: a blank canvas
         (iOS's canvas cap) keeps the full image instead (1321: the full images made the restored set bigger than before) */
      if (t.flipY && ow > 1 && im.width > ow) { try { const cv = document.createElement('canvas'); cv.width = ow; cv.height = oh; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, ow, oh);
          const d = g.getImageData(0, 0, ow, oh).data; let ok = false; for (let i = 3; i < d.length; i += 4 * 97) if (d[i] > 0) { ok = true; break; } if (ok) { cv.userData = 'fxhalf'; t.image = cv; t.needsUpdate = true; CTXL.reloaded++; continue; } cv.width = cv.height = 0; } catch (e) {} }
      t.image = im; t.needsUpdate = true; CTXL.reloaded++; } res(); }, undefined, () => { CTXL.failed += list.length; res(); }));
  for (const f of CTXL.envRebuild) try { f(); } catch (e) {} /* again, now the sky's own pixels are back (it is the lighting's source) */
  try { model && model.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) if (m) for (const k in m) if (m[k] && m[k].isTexture) m[k].userData.hp = null; }); } catch (e) {}
  console.warn('[ctx] restore reload done', CTXL.reloaded, 'failed', CTXL.failed); }
// TEXTURE SWEEP (1275, his tex 353 MB; measured here: 120 MB of it was GLB maps the backdrop / props had copied into SHADER UNIFORMS before the load-time
// shrink landed): on a phone, every 4 s, any GLB texture (gsrc) still drawn over TEXCAP.phone that is not the hero's (noRel) or near the camera (guns, jetpack)
// is shrunk the same way (00 texShrinkAll: a bitmap copy in a new texture, swapped into every material + uniform holding it, the original freed).
setInterval(() => { if (!MEMSAFE.cap || typeof TEXCAP === 'undefined') return; try { texShrinkAll(scene, TEXCAP.phone, (w, h, rw, rh) => { TEXCAP.n++; TEXCAP.sweep = (TEXCAP.sweep || 0) + 1; TEXCAP.saved += (w * h - rw * rh) * 4 * 1.333; },
  t => t.userData.gsrc && !t.userData.noRel && !t.userData.near && !t.userData.shrunk); } catch (e) {} }, 4000);
// NET RETRY (1263, his "could a bad cell connection cause it?"): a model whose download / parse fails is fetched again (2 more tries, 1 s then 4 s); a final
// failure counts as 'net fail' in the chip (00 NETF; textures retry the same way) -- so a network failure reads apart from a memory bug.
{ const ld0 = gltfLoader.load.bind(gltfLoader); gltfLoader.load = function (url, onLoad, onProg, onErr) { const go = n => ld0(url, onLoad, onProg, e => {
    if (n < 2) { NETF.retry++; console.warn('[netf] model retry', n + 1, url); setTimeout(() => go(n + 1), 1000 * (n + 1) * (n + 1)); } else { NETF.fail++; console.warn('[netf] model FAILED', url); if (onErr) onErr(e); } }); return go(0); }; }
// (Colin, Dec 7: after an iOS memory crash + reload, R0-H4 played as a black shell -- its one WebP texture had failed to decode under memory pressure, and
// GLTFLoader leaves a material with NO map when an image fails) TEXTURE RETRY: every GLB load is checked -- each material whose glTF declares a base-color
// texture but came back without a map gets it reloaded (the parser's caches cleared, up to 3 tries, 0.8 / 1.6 / 2.4 s apart) and put back (clones + bots
// share the material, so they're fixed too). TEXFIX.miss / fixed / failed show on the FPS chip ('tex miss').
const TEXFIX = { miss: 0, fixed: 0, failed: 0 };
// HERO MAP PROBE (1258, his: "picked a player, went in game, black again, no textures"): a hero / character model's textures are marked noRel (00 MEMREL never
// touches them) and every base map is probed as it loads -- drawn into an 8 x 8 canvas (after a red test pixel proves the canvas itself still draws, iOS's
// canvas cap) -- and a BLACK one is re-decoded from the GLB and its pixels put back into the SAME texture (every clone / x-ray copy shares it). Chip: hero maps.
const HEROMAP = { ok: 0, black: 0, refetched: 0, unk: 0, other: 0, empty: 0, live: '' };
function texEmpty(im) { try { if (!im) return true; const w = im.width || im.naturalWidth; if (!w) return true; const c = mapBlack.c || (mapBlack.c = document.createElement('canvas')); c.width = c.height = 8; const g = c.getContext('2d', { willReadFrequently: true }); if (!g) return null;
  g.fillStyle = '#f00'; g.fillRect(0, 0, 8, 8); if (g.getImageData(0, 0, 1, 1).data[0] < 200) return null; g.clearRect(0, 0, 8, 8); g.drawImage(im, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return false; return true; } catch (e) { return null; } }
// IN GAME: every texture actually bound to HER (the live model, its clones / x-ray / shell copies included) is probed once per texture version, 3 s after she
// changes and every 10 s: base maps for black, the rest for empty. The chip shows the verdict (HEROMAP.live).
setInterval(() => { try { if (typeof model === 'undefined' || !model) return; let ok = 0, bl = 0, em = 0, un = 0; const seen = new Set();
  model.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) if (m) for (const k in m) { const t = m[k]; if (!t || !t.isTexture || seen.has(t) || t.isRenderTargetTexture) continue; seen.add(t);
    const key = t.version + ':' + (t.image && (t.image.width || t.image.naturalWidth)); if (t.userData.hp !== key) { t.userData.hp = key; t.userData.hv = k === 'map' ? mapBlack(t.image) : texEmpty(t.image); }
    const v = t.userData.hv; if (v === null) un++; else if (v) { if (k === 'map') bl++; else em++; } else ok++; } });
  HEROMAP.live = bl || em ? 'BLACK ' + bl + (em ? ' empty ' + em : '') : 'OK ' + ok + (un ? ' ?' + un : '');
  /* (1271, his "just starting the game, everything's black") a BLACK hero map re-decodes EVERY texture from its source (00 CTXL), at most once a minute */
  if (bl && typeof ctxReload === 'function' && performance.now() - (HEROMAP.autoT || -1e9) > 60000) { HEROMAP.autoT = performance.now(); HEROMAP.auto = (HEROMAP.auto || 0) + 1; console.warn('[heromap] BLACK in game: reloading every texture'); ctxReload(); } } catch (e) {} }, 3000);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'RELOAD TEXTURES' + (CTXL.reloaded ? ' (' + CTXL.reloaded + ' re-decoded' + (CTXL.failed ? ', ' + CTXL.failed + ' failed' : '') + ')' : '') + (HEROMAP.auto ? ' auto x' + HEROMAP.auto : ''); lb(); setInterval(lb, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.textContent = 'RELOADING...'; ctxReload().then(lb); }); perfRow('PERFORMANCE', b); }, 0);
function mapBlack(im) { try { if (!im || !(im.width || im.naturalWidth)) return true; const c = mapBlack.c || (mapBlack.c = document.createElement('canvas')); c.width = c.height = 8;
  const g = c.getContext('2d', { willReadFrequently: true }); if (!g) return null; g.fillStyle = '#f00'; g.fillRect(0, 0, 8, 8); const r = g.getImageData(0, 0, 1, 1).data; if (r[0] < 200) return null; /* the probe canvas itself is dead: unknown */
  g.clearRect(0, 0, 8, 8); g.drawImage(im, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let mx = 0; for (let i = 0; i < d.length; i += 4) mx = Math.max(mx, d[i], d[i + 1], d[i + 2]); return mx < 6; } catch (e) { return null; } }
function heroMapCheck(gltf) { const P = gltf && gltf.parser, J = P && P.json; if (!gltf || !gltf.scene) return; const todo = [], seen = new Set();
  gltf.scene.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) { if (!m) continue; for (const k in m) { const t = m[k]; if (t && t.isTexture) t.userData.noRel = 1; }
    for (const k in m) { const t = m[k]; if (!t || !t.isTexture || k === 'map' || seen.has(t)) continue; seen.add(t); const e = texEmpty(t.image); if (e === true) { HEROMAP.empty++; console.warn('[heromap] empty', k); } else if (e === false) HEROMAP.other++; }   /* the FULL set: normal / rough / emissive maps may be dark, so only 'no pixels at all' counts */
    if (!m.map || seen.has(m.map)) continue; seen.add(m.map); const b = mapBlack(m.map.image); if (b === null) { HEROMAP.unk++; continue; } if (!b) { HEROMAP.ok++; continue; }
    HEROMAP.black++; const a = J && P.associations && P.associations.get(m), mi = a && a.materials, md = mi != null && J.materials ? J.materials[mi] : null, bt = md && md.pbrMetallicRoughness && md.pbrMetallicRoughness.baseColorTexture;
    if (bt) todo.push({ m, bt, tex: m.map }); } });
  if (todo.length) { console.warn('[heromap] black base maps:', todo.length); texFixTry(todo, P, 0); } return todo.length; }
function texFixCheck(gltf) { const P = gltf && gltf.parser, J = P && P.json; if (!J || !J.materials || !gltf.scene) return; const todo = [];
  gltf.scene.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) { if (!m || m.map || todo.some(t => t.m === m)) continue; const a = P.associations && P.associations.get(m), mi = a && a.materials; if (mi == null) continue;
    const md = J.materials[mi], bt = md && md.pbrMetallicRoughness && md.pbrMetallicRoughness.baseColorTexture; if (bt) todo.push({ m, bt }); } });
  if (!todo.length) return; TEXFIX.miss += todo.length; console.warn('[texfix] missing base maps:', todo.length); texFixTry(todo, P, 0); return todo.length; }
function texFixTry(todo, P, k) { setTimeout(async () => { try { if (P.cache && P.cache.removeAll) P.cache.removeAll(); P.textureCache = {}; P.sourceCache = {}; } catch (e) {}
  for (const t of todo) { if (t.done) continue; const params = {}; try { await P.assignTexture(params, 'map', t.bt, THREE.SRGBColorSpace); } catch (e) {} if (params.map && t.tex) { if (mapBlack(params.map.image) === true) continue; t.tex.image = params.map.image; t.tex.needsUpdate = true; t.done = 1; HEROMAP.refetched++; } else if (params.map) { t.m.map = params.map; t.m.needsUpdate = true; t.done = 1; TEXFIX.fixed++; } }
  const left = todo.filter(t => !t.done); if (left.length && k < 2) texFixTry(left, P, k + 1); else if (left.length) { TEXFIX.failed += left.length; console.warn('[texfix] still missing after retries:', left.length); } }, 800 * (k + 1)); }
{ const ld = gltfLoader.load.bind(gltfLoader); gltfLoader.load = function (url, onLoad, onProg, onErr) { return ld(url, g => { let miss = 0; try { const P = g.parser; if (P && P.associations) for (const [o, a] of P.associations) if (o && o.isTexture && a && a.textures != null) { o.userData.gsrc = [url, a.textures]; ctxReg('glb', o); } } catch (e) {} /* 00 CONTEXT RESTORE recipe */ try { g.scene.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) if (m) m.userData.srcMap = !!m.map; }); } catch (e) {} /* (1530) the MAP AUDIT: what the file gave each material */ try { miss = texFixCheck(g) || 0; } catch (e) {} try { if (/models\/characters\//.test(url) || TEXCAP.keep.test(url)) miss += heroMapCheck(g) || 0;
      else { const nr = /models\/(guns|weapons|jetpack)/.test(url); g.scene.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) if (m) for (const k in m) { const t = m[k]; if (t && t.isTexture && !t.userData.noRel) { t.userData.relOK = 1; if (nr) t.userData.near = 1; } } }); } } catch (e) {}   /* 00 MEMREL is OPT-IN: only these (static model maps) */ if (onLoad) onLoad(g);
    /* (crash build) nothing reads the parser after load: drop its caches so the decoded full-size <img>s are not pinned for the page's life (a retry keeps them) */
    if (!miss && g.parser) setTimeout(() => { try { const P = g.parser; P.cache && P.cache.removeAll(); P.textureCache = {}; P.sourceCache = {}; } catch (e) {} }, 4000); }, onProg, onErr); }; }
// TEXTURE CAP (frame-rate pass, his: "we have 2K textures but 1K is often enough"): every loaded model's maps over TEXCAP.max are redrawn at
// 1024 before they reach the GPU (a 2048 map with mips is ~22 MB of phone memory, 1024 ~5.6 MB; enemies / props / guns never fill enough of
// the screen to show the difference). The heroines (TEXCAP.keep) keep their full maps so her face and hair stay sharp.
const TEXCAP = { raw: /models\/enemies\/spider_walker/, max: 1024, phone: (() => { try { return +(localStorage.getItem('santa.texphone') || 512); } catch (e) { return 512; } })(), saved: 0, keep: /models\/(characters\/)?(jax|gillie|cybergirl|robothead|peaches|roach|cyber_suit|cyanide|cyanide_base)/ /* (build 628: build 627 moved them into models/characters -- the old pattern stopped matching and every hero's 2K map was being cut to 1K) */, n: 0 }, _texCapped = new WeakSet(), _texSmall = new WeakMap();
// (R0-H4 V2, his iPhone after a tab crash + reload: the hero 'a dark shell, no textures') iOS caps the total canvas memory and then hands back a canvas that draws
// NOTHING (no error): the cut-down map went up black. Probe a few pixels after the draw -- all clear = the canvas failed: keep the original full-size image.
function texDrawn(g2, w, h) { try { for (let i = 0; i < 9; i++) { const d = g2.getImageData(Math.floor(w * (.1 + .4 * (i % 3))), Math.floor(h * (.1 + .4 * Math.floor(i / 3))), 1, 1).data; if (d[3] > 0) return true; } } catch (e) { return true; } return false; }
function texCap(root, url) { const near = /models\/(guns|weapons|characters|jetpack)/.test(url || ''), mx = MEMSAFE.cap && !near ? TEXCAP.phone : TEXCAP.max;   /* (1275, his tex 353 MB) on a phone, what is never close to the camera: 512 */
  texShrinkAll(root, mx, (w, h, rw, rh) => { TEXCAP.n++; TEXCAP.saved += (w * h - rw * rh) * 4 * 1.333; }); }   /* (1263) BITMAP SHRINK (00), not a canvas: iOS's canvas-memory cap drew these blank */
{ const ld = gltfLoader.load.bind(gltfLoader); gltfLoader.load = (url, onLoad, ...rest) => ld(url, g => { if (TEXCAP.raw.test(url)) {} /* (1513) the walkers: no runtime shrink (see 05j) */ else if (!TEXCAP.keep.test(url)) texCap(g.scene, url); else if (MEMSAFE.cap) texShrinkAll(g.scene, 1024, (w, h, rw, rh) => { TEXCAP.n++; TEXCAP.saved += (w * h - rw * rh) * 4 * 1.333; }); /* (1275) the heroes too, on a phone: 1024 (2048 = 21 MB each) */ onLoad && onLoad(g); }, ...rest); }
// THE X-RAY (build 127, his: "when something obstructs the camera's view, see through it -- semi transparent, or an x-ray / illuminated version of her
// through the wall"): every one of her meshes WRITES 1 to the stencil; a twin of each (same geometry + skeleton) is drawn after the world in a glowing
// see-through colour ONLY where it is BEHIND something (depth GREATER) and NOT over her own body (stencil != 1) -- her silhouette through any wall
const XRAY = { col: new THREE.Color(.35, 1.4, 2.2), op: .55, pull: { value: (() => { try { return localStorage.getItem('santa.xslack') === '0' ? 0 : .2; } catch (e) { return .2; } })() } };
// (1403, Colin on BUNNY BASIC: "her feet disappear under the sidewalk, then the blue X-RAY silhouette blinks on every ~30 frames -- it shouldn't toggle on a few
// cm of occlusion") X-RAY SLACK: the twin's vertices are pulled XRAY.pull m toward the camera along the view ray (the same pixel on screen, nearer in depth), so
// its GreaterDepth test only passes where something is MORE than that in front of her -- a kerb over her soles, her own clip bobbing a sole through a step, no
// longer light her up. Perf LOOK: X-RAY SLACK 20 CM / OFF (santa.xslack). A uniform: the switch never recompiles.
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'X-RAY SLACK ' + (XRAY.pull.value ? Math.round(XRAY.pull.value * 100) + ' CM (shallow cover ignored)' : 'OFF (any cover shows her)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); XRAY.pull.value = XRAY.pull.value ? 0 : .2; try { localStorage.setItem('santa.xslack', XRAY.pull.value ? '1' : '0'); } catch (er) {} lb(); }); try { perfRow('LOOK', b); } catch (e) {} }, 0);
function xrayChar(rec) {
  const mat = new THREE.MeshBasicMaterial({ color: XRAY.col, transparent: true, opacity: XRAY.op, depthWrite: false, depthFunc: THREE.GreaterDepth, toneMapped: false,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp });
  mat.onBeforeCompile = sh => { sh.uniforms.uXPull = XRAY.pull; sh.vertexShader = 'uniform float uXPull;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  { float xl = length(mvPosition.xyz); mvPosition.xyz *= max(.05, 1. - uXPull / max(xl, 1e-3)); gl_Position = projectionMatrix * mvPosition; }'); };
  mat.customProgramCacheKey = () => 'xrayPull1';
  const twins = [];
  rec.scene.traverse(o => { if (!o.isMesh || o.userData.xray) return;
    for (const m of [].concat(o.material)) { m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp; }
    const t = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, mat) : new THREE.Mesh(o.geometry, mat);
    if (o.isSkinnedMesh) t.bind(o.skeleton, o.bindMatrix); t.userData.xray = 1; t.renderOrder = 20; t.frustumCulled = false; t.castShadow = false; twins.push([o, t]); });
  for (const [o, t] of twins) { o.parent.add(t); t.position.copy(o.position); t.quaternion.copy(o.quaternion); t.scale.copy(o.scale); }
  rec.xray = mat;
}
// what she CARRIES counts as her too (the gun in her hand / holster, the launcher, the sword): it writes the same stencil, so it never shows her x-ray
function xraySweep() { for (const root of [model, launcher, longGun, pick, typeof DVF !== 'undefined' ? DVF.m : null]) /* DVF.m: the present on his back (12w) */ if (root) root.traverse(o => { if (!o.isMesh || o.userData.xray || o.userData.stw) return; o.userData.stw = 1;
  for (const m of [].concat(o.material)) { if (!m) continue; m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp; } }); }
// HERO HUE (his, build 369: "the game is called CYANIDE and it's mostly magenta -- if she's our main character maybe she should literally be CYAN.
// Do a tint and a HUE ROLL"; colour-coded factions to come: cyan / magenta / yellow-orange / green). A look switch on the perf panel: her ARMOUR
// band (the pink / magenta / violet hues, saturated, not dark) is rolled to the preset's hue in the shader, keeping its own spread; skin, hair,
// eyes, her cyan lights and the dark parts are outside the band and stay. Runs AFTER the glow pass (01 glowPatch judges her ORIGINAL colours,
// so a cyan suit does not light up as 'cyan lights'), and the glow it made is rolled with it. Uniforms only: a switch never recompiles. Her
// clones (the select stage, online puppets: skClone) share the materials, so they follow.
const HUE = { presets: {
    ORIGINAL: null,
    CYAN: { to: 186, k: .85, sat: 1.05, val: 1.04 },
    YELLOW: { to: 42, k: .7, sat: 1.0, val: 1.12 },
    GREEN: { to: 128, k: .8, sat: .92, val: 1.02 },
    MAGENTA: { to: 308, k: .45, sat: 1.12, val: 1.0 } },     // her own band, pulled together onto ONE clean magenta (the faction colour)
  order: ['ORIGINAL', 'CYAN', 'YELLOW', 'GREEN', 'MAGENTA'], mode: 'ORIGINAL', from: 302,
  U: { uHueOn: { value: 0 }, uHueTo: { value: 0 }, uHueK: { value: 1 }, uHueSat: { value: 1 }, uHueVal: { value: 1 } },
  // each heroine's OWN armour band (def.hue): centre hue, the hue ramp in / out (deg), the saturation + value floors (ramps). CYANIDE: the pinks / magentas
  // / violets; YELLOW (build 408): her yellow-orange armour -- her skin is a warm brown just below it (hue 5-25), so the band starts at 27
  BANDS: { pink: { from: 302, hue: [246, 262, 348, 357], sat: [.42, .56], val: [.08, .18] }, yellow: { from: 38, hue: [24, 29, 58, 66], sat: [.55, .68], val: [.5, .6] } } };
try { const v = localStorage.getItem('santa.herohue'); if (HUE.order.includes(v)) HUE.mode = v; } catch (e) {}
function heroHueSet(m) { if (!HUE.order.includes(m)) return; HUE.mode = m; const P = HUE.presets[m], U = HUE.U; U.uHueOn.value = P ? 1 : 0;
  if (P) { U.uHueTo.value = P.to / 360; U.uHueK.value = P.k; U.uHueSat.value = P.sat; U.uHueVal.value = P.val; }
  try { localStorage.setItem('santa.herohue', m); } catch (e) {} if (heroHueSet.lbl) heroHueSet.lbl(); }
heroHueSet(HUE.mode);
const HUEGLSL = `uniform float uHueOn, uHueTo, uHueFrom, uHueK, uHueSat, uHueVal; uniform vec4 uHueBand; uniform vec4 uHueSV;
vec3 hhHsv(vec3 c) { vec4 K = vec4(0., -1. / 3., 2. / 3., -1.); vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g)); vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y), e = 1e-10; return vec3(abs(q.z + (q.w - q.y) / (6. * d + e)), d / (q.x + e), q.x); }
vec3 hhRgb(vec3 c) { vec3 p = abs(fract(c.xxx + vec3(1., 2. / 3., 1. / 3.)) * 6. - 3.); return c.z * mix(vec3(1.), clamp(p - 1., 0., 1.), c.y); }
// the band (perceptual: gamma-encoded): pink / magenta / violet, saturated, not near-black; returns the rolled colour + the mask
vec4 hhRoll(vec3 lin) { vec3 s = pow(max(lin, vec3(0.)), vec3(.4545)); vec3 h = hhHsv(s); float deg = h.x * 360.;
  float m = smoothstep(uHueBand.x, uHueBand.y, deg) * (1. - smoothstep(uHueBand.z, uHueBand.w, deg)) * smoothstep(uHueSV.x, uHueSV.y, h.y) * smoothstep(uHueSV.z, uHueSV.w, h.z);   // her band (HUE.BANDS: CYANIDE's sat floor keeps her muted-pink skin out)
  float dh = h.x - uHueFrom; dh -= floor(dh + .5);   // signed distance from the band's centre, wrapped
  vec3 r = hhRgb(vec3(fract(uHueTo + dh * uHueK), clamp(h.y * uHueSat, 0., 1.), h.z * uHueVal));
  return vec4(pow(r, vec3(2.2)), m); }`;
function heroHuePatch(m, bandName = 'pink') { if (!m || m.userData.hueP || !m.isMeshStandardMaterial) return; m.userData.hueP = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  const B = HUE.BANDS[bandName] || HUE.BANDS.pink, own = { uHueFrom: { value: B.from / 360 }, uHueBand: { value: new THREE.Vector4(...B.hue) }, uHueSV: { value: new THREE.Vector4(B.sat[0], B.sat[1], B.val[0], B.val[1]) } };
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, HUE.U, own);
    sh.fragmentShader = HUEGLSL + '\n' + sh.fragmentShader.replace('#include <lights_physical_fragment>', `if (uHueOn > .5) {
      vec4 hr = hhRoll(diffuseColor.rgb); diffuseColor.rgb = mix(diffuseColor.rgb, hr.rgb, hr.a);
      float em = max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b));
      if (em > 1e-4) { vec4 he = hhRoll(totalEmissiveRadiance / em); totalEmissiveRadiance = mix(totalEmissiveRadiance, he.rgb * em, he.a); } }   // her glow follows the roll
    #include <lights_physical_fragment>`); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|hue1'; }; m.needsUpdate = true; }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return;
  const b = document.createElement('button'); heroHueSet.lbl = () => b.textContent = 'HERO HUE ' + HUE.mode; heroHueSet.lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); heroHueSet(HUE.order[(HUE.order.indexOf(HUE.mode) + 1) % HUE.order.length]); sfxSet('ui', .5, 1.1, 1.2); });
  row.insertBefore(b, row.firstChild); if (window.JAX) window.JAX.hue = { set: heroHueSet, HUE }; });
// HERO GLOW (his: "one of my favourite parts about the ORIGINAL hero is that she GLOWS in lots of different places, and none of the new characters have any
// glow -- the same treatment: special spots get different colours, a few accent glows on some of the armour"). Per heroine, a few COLOUR KEYS read off her
// own texture (measured: tools -- the bright / saturated hue clusters of each atlas): each key lights the texels in its hue / saturation / value window in
// their OWN colour, brightened (or a tint), x k -- a slow pulse rippling across her UVs, brighter at NIGHT / DREAM (TIME.f), peaks around the bloom
// threshold (2.5) so it blooms softly. Keys inside her HERO HUE band roll with it (the hue pass rolls emission too); contrast accents (cyan trims) stay.
// The original CYANIDE keeps her own (01 glowPatch). Shared materials: the select stage + online puppets glow the same. Max 6 keys.
//   key: { hue: [in0, in1, out0, out1] deg (ramps in, ramps out; inside 0..360), sat: [a, b], val: [a, b], k, pulse: 0..1, tint: [r, g, b] (optional, mixed .5) }
/* (Colin, Dec 14: "CYAN is a SPOT COLOUR ... reserved for Cyan's hair, special powers and super weapons ... her hair should stand out, maybe glow a little
   brighter") HAIR GLOW: every CYAN skin gets one more HERO GLOW key, its HAIR: the teal band of her texture (measured off each skin's head texels: hue
   165-195, sat .3-.7 -- below the old keys' sat / val floors on purpose, so it was unlit) and ONLY on the head (aHGHead: each vertex's skin weight on the
   Head bones, 0..1, set at load), so the teal of her suit / boots stays as it was. Its light keeps the hair's own shading (x .35 + .65 value) and shimmers
   (a slow pulse running across the strands); x uHGNight like every key (night reads brighter). Peak emissive ~1.7 (x1.5) / ~3.3 (x2.0) HDR: under ~4, no
   bloom smear. Perf LOOK: HAIR GLOW 1.0 (old: no hair key) / 1.5 (default) / 2.0 (santa.hairglow). */
const HAIRG = { f: (() => { try { const v = +localStorage.getItem('santa.hairglow'); return [1, 1.5, 2].includes(v) ? v : 1.5; } catch (e) { return 1.5; } })(), base: 2.3, mats: new Set() };
HAIRG.k = () => Math.max(0, HAIRG.f - 1) * HAIRG.base;
const HAIRKEY = () => ({ hue: [152, 160, 202, 210], sat: [.2, .3], val: [.1, .22], k: 0, pulse: .35, hair: true, tint: [.05, .95, 1] });   /* (tint: half toward pure cyan -- at night the texel colour alone washed toward white) */
const HERO_GLOW = {
  cyanrobe: [HAIRKEY()],   // (Dec 14 HAIR GLOW) CYAN MYSTIC: her hair only
  cyber: [HAIRKEY()],      // CYANIDE CLASSIC: her hair (her lights are 01 glowPatch's)
  cyanb: [    // (759) as CYANIDE: her cyan lights + brightest magenta
    { hue: [165, 172, 198, 206], sat: [.55, .66], val: [.7, .8], k: 2.6, pulse: .3 },
    { hue: [300, 308, 335, 342], sat: [.45, .6], val: [.88, .95], k: .9, pulse: .25 },
    HAIRKEY() ],
  cyan: [     // (build 738) the new CYANIDE: her cyan lights (boots, helmet discs, arm slits; her teal hair stays below the floors) + her brightest magenta armour lights
    { hue: [165, 172, 198, 206], sat: [.55, .66], val: [.7, .8], k: 2.6, pulse: .3 },
    { hue: [300, 308, 335, 342], sat: [.45, .6], val: [.88, .95], k: .9, pulse: .25 },
    HAIRKEY() ],
  cyberx: [   // (build 714) CYANIDE X: her small cyan lights (chest gem, thigh / shin slits -- her teal HAIR sits below these sat / val floors) + her brightest magenta lights
    { hue: [165, 172, 198, 206], sat: [.55, .66], val: [.7, .8], k: 2.6, pulse: .3 },
    { hue: [300, 308, 335, 342], sat: [.45, .6], val: [.88, .95], k: 1.0, pulse: .25 },
    HAIRKEY() ],
  // (build 708, his: 'the regular character with their own certain colours glowing -- a certain hue of their ARMOUR glowing'): spot keys, measured off each atlas
  peaches: [  // her hot pink is everywhere (hair too): only the most saturated, brightest pink lights (boot / arm lights, headphones ~ .6 %), + her boots' teal bits
    { hue: [324, 330, 350, 356], sat: [.7, .8], val: [.86, .94], k: 1.6, pulse: .3 },
    { hue: [165, 172, 200, 208], sat: [.35, .5], val: [.5, .62], k: 2.4, pulse: .25 } ],
  robot: [    // his cyan wrist bands (an orange key for the lens lit his whole hoodie: its texels are as bright as the lens -- his face spotlight is the lens' light)
    { hue: [168, 175, 196, 203], sat: [.38, .52], val: [.6, .72], k: 2.6, pulse: .3 } ],
  roach: [    // (build 706, his: "Roach hasn't got any glow anywhere ... I liked how the original girl had some glow") -- measured: his atlas is all magenta (310-335 deg);
              // the brightest texels (~1.6 %) are his lights -> they glow in their own colour, pulsing; the saturated mid armour a faint glow like CYANIDE's pink band.
              // The cyan inner energy is in his TUBES (tubePulsePatch): a pulse travelling down each one
    { hue: [298, 306, 342, 350], sat: [.28, .42], val: [.84, .92], k: 2.6, pulse: .35 },
    { hue: [304, 311, 338, 346], sat: [.55, .68], val: [.6, .72], k: .38, pulse: .15 } ],
  cyber2: [   // the SUIT: pale cyan lights, the brightest magenta highlights
    { hue: [150, 158, 188, 196], sat: [.3, .4], val: [.6, .72], k: 2.4, pulse: .3 },   // (sat floor: her pale blue-grey HAIR stays unlit)
    { hue: [298, 305, 330, 338], sat: [.55, .7], val: [.86, .94], k: .55, pulse: .2 } ],
  cyber3: [   // CYANIDE 03: the cyan / light-blue trim, the violet accents, the red-pink highlights
    { hue: [168, 174, 192, 198], sat: [.5, .62], val: [.6, .7], k: 2.4, pulse: .3 },   // (her cyan-blue HAIR is ~200 deg and darker: it stays unlit)
    { hue: [268, 275, 292, 298], sat: [.5, .62], val: [.72, .84], k: 1.0, pulse: .25 },
    { hue: [332, 338, 356, 360], sat: [.55, .68], val: [.78, .88], k: 1.2, pulse: .35 } ],
  cyber4: [   // YELLOW: pale cyan lights, the magenta rings, gold glints on the brightest armour + (his: "no SHINE") her armour's own glow, like CYANIDE's pink band
    { hue: [150, 160, 205, 215], sat: [.16, .26], val: [.5, .62], k: 3.2, pulse: .3 },
    { hue: [298, 306, 340, 348], sat: [.36, .48], val: [.4, .52], k: 2.6, pulse: .35, tint: [1, .25, .85] },
    { hue: [24, 29, 58, 66], sat: [.55, .68], val: [.5, .62], k: .32, pulse: .12 },
    { hue: [28, 34, 50, 56], sat: [.78, .88], val: [.95, .99], k: .35, pulse: .4, tint: [1, .78, .3] } ] };
// HERO PAINT (his, on YELLOW: "a lot of the others got this nice tinting and PAINTING of certain areas, and she doesn't have that or any glow"). The
// original CYANIDE's painted look is her TEXTURE: pink camouflage patches over suit + skin that her pink-band glow lights (and HERO HUE rolls -- lime on
// YELLOW). YELLOW's atlas has no patches, so hers are made: blotches of 3D noise on her REST-pose body (they stick to her as she moves; her atlas is too
// fragmented to paint in), only on her armour band, in her palette -- mostly pale gold, a few cyan / magenta flecks -- the texture's detail kept under
// them, glowing softly (x night, under the bloom threshold). Inside her HERO HUE band, so they roll with it like CYANIDE's.
//   { band: [hue in0, in1, out0, out1], sv: [sat a, b, val a, b], freq (per m), cover (0..1), cols: [[r,g,b,share]...], k (glow), tint (albedo mix) }
const HERO_PAINT = {
  cyber4: { band: [24, 29, 58, 66], sv: [.5, .62, .35, .48], freq: 6, cover: .42, k: .7, tint: .88,   // cream / pale gold reads on her yellow (gold on gold did not)
    cols: [[1, .96, .78, .66], [.35, 1, 1, .18], [1, .3, .85, .16]] } };
function heroPaintPatch(m, P) { if (!m || m.userData.hpP || !P || !m.isMeshStandardMaterial) return; m.userData.hpP = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  const own = { uHPBand: { value: new THREE.Vector4(...P.band) }, uHPSV: { value: new THREE.Vector4(...P.sv) }, uHPF: { value: new THREE.Vector4(P.freq, P.cover, P.k, P.tint) },
    uHPC: { value: P.cols.map(c => new THREE.Vector4(...c)) } };
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, own, HGU, HPAINT);
    sh.vertexShader = 'varying vec3 vHPPos;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHPPos = position;   // the REST pose: the patches ride the body');
    const hdr = /uniform float uHGNight\b/.test(sh.fragmentShader) ? '' : 'uniform float uHGNight;';
    sh.fragmentShader = `varying vec3 vHPPos; uniform vec4 uHPBand, uHPSV, uHPF, uHPC[${P.cols.length}]; ${hdr} ${/uniform float uHPaint\b/.test(sh.fragmentShader) ? '' : 'uniform float uHPaint;'}
float hpH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float hpN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hpH(i), hpH(i + vec3(1, 0, 0)), f.x), mix(hpH(i + vec3(0, 1, 0)), hpH(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hpH(i + vec3(0, 0, 1)), hpH(i + vec3(1, 0, 1)), f.x), mix(hpH(i + vec3(0, 1, 1)), hpH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float hpF(vec3 p) { return .55 * hpN(p) + .3 * hpN(p * 2.07 + 7.3) + .15 * hpN(p * 4.3 + 1.7); }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 hpE = vec3(0.);
      { vec3 s = pow(max(diffuseColor.rgb, vec3(0.)), vec3(.4545)); float mx = max(s.r, max(s.g, s.b)), mn = min(s.r, min(s.g, s.b)), d = mx - mn, sat = d / max(mx, 1e-3);
        float hue = d < 1e-4 ? 0. : (mx == s.r ? mod((s.g - s.b) / d, 6.) : mx == s.g ? (s.b - s.r) / d + 2. : (s.r - s.g) / d + 4.) * 60.;
        float arm = smoothstep(uHPBand.x, uHPBand.y, hue) * (1. - smoothstep(uHPBand.z, uHPBand.w, hue)) * smoothstep(uHPSV.x, uHPSV.y, sat) * smoothstep(uHPSV.z, uHPSV.w, mx);
        vec3 q = vHPPos * uHPF.x; float n = hpF(q), blot = smoothstep(1. - uHPF.y - .04, 1. - uHPF.y + .04, n) * arm * uHPaint;   /* (708) HERO PAINT switch */
        if (blot > .001) { float pick = hpN(q * .7 + 13.1), acc = 0.; vec3 pc = uHPC[0].rgb;
          for (int i = 0; i < ${P.cols.length}; i++) { acc += uHPC[i].w; if (pick <= acc) { pc = uHPC[i].rgb; break; } }
          float lum = dot(diffuseColor.rgb, vec3(.3, .55, .15)) / max(mx * mx, 1e-3);
          diffuseColor.rgb = mix(diffuseColor.rgb, pc * pc * (.55 + .45 * clamp(lum, 0., 1.)), blot * uHPF.w);   // the paint (linear), the texture's shading kept
          hpE = pc * pc * blot * uHPF.z; } }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hpE * uHGNight;'); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|hpaint' + P.cols.length; }; m.needsUpdate = true; }
const HGU = { uHGNight: { get value() { return .65 + .55 * (TIME.f || 0); } } };
function heroGlowPatch(m, keys) { if (!m || m.userData.hgP || !keys || !m.isMeshStandardMaterial) return; m.userData.hgP = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  const n = Math.min(6, keys.length), V4 = a => new THREE.Vector4(...a), own = {
    uHGHue: { value: keys.slice(0, n).map(k => V4(k.hue)) }, uHGSV: { value: keys.slice(0, n).map(k => V4([...k.sat, ...k.val])) },
    uHGK: { value: keys.slice(0, n).map(k => V4([...(k.tint || [0, 0, 0]), k.k])) }, uHGP: { value: keys.slice(0, n).map((k, i) => V4([k.pulse || 0, i * 1.7, k.tint ? .5 : 0, k.hair ? 1 : 0])) } };
  const hair = keys.slice(0, n).map((k, i) => k.hair ? i : -1).filter(i => i >= 0); if (hair.length) { for (const i of hair) own.uHGK.value[i].w = HAIRG.k(); m.userData.hgHair = hair; HAIRG.mats.add(m); }
  m.userData.hgU = own; m.userData.hgK = keys.slice(0, n).map(k => k.k); // (706) kept for a per-hero glow switch (ROACH GLOW)
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, own, HGU, { uGT: GLOWU.uGT });
    const gt = /uniform float uGT\b/.test(sh.fragmentShader) ? '' : 'uniform float uGT;';   // (01 glowPatch, when it ran first, already declared it: twice = no shader at all)
    const nt = /uniform float uHGNight\b/.test(sh.fragmentShader) ? '' : 'uniform float uHGNight;';   // (HERO PAINT, when it ran first, declared it)
    if (hair.length && !/attribute float aHGHead/.test(sh.vertexShader)) sh.vertexShader = 'attribute float aHGHead; varying float vHGHead;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHGHead = aHGHead;');
    sh.fragmentShader = `uniform vec4 uHGHue[${n}], uHGSV[${n}], uHGK[${n}], uHGP[${n}]; ${nt} ${gt} ${hair.length ? 'varying float vHGHead;' : ''}\n` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 s = pow(max(diffuseColor.rgb, vec3(0.)), vec3(.4545)); float mx = max(s.r, max(s.g, s.b)), mn = min(s.r, min(s.g, s.b)), d = mx - mn, sat = d / max(mx, 1e-3);
        float hue = d < 1e-4 ? 0. : (mx == s.r ? mod((s.g - s.b) / d, 6.) : mx == s.g ? (s.b - s.r) / d + 2. : (s.r - s.g) / d + 4.) * 60.;
        vec3 bright = diffuseColor.rgb / max(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), 1e-3);   // her own colour at full value
        #ifdef USE_MAP
          float ph = vMapUv.x * 9. + vMapUv.y * 5.;
        #else
          float ph = 0.;
        #endif
        for (int i = 0; i < ${n}; i++) { vec4 H = uHGHue[i];
          float inH = smoothstep(H.x, H.y, hue) * (1. - smoothstep(H.z, H.w, hue));   // (keys stay inside 0..360: none wraps)
          float m = inH * smoothstep(uHGSV[i].x, uHGSV[i].y, sat) * smoothstep(uHGSV[i].z, uHGSV[i].w, mx);
          m *= mix(1., ${hair.length ? 'clamp(vHGHead, 0., 1.)' : '1.'}, uHGP[i].w);   /* (HAIR GLOW) a hair key only on her head */
          float pul = 1. - uHGP[i].x + uHGP[i].x * (.5 + .5 * sin(uGT * 1.6 + uHGP[i].y + ph));
          vec3 c = mix(bright, uHGK[i].rgb, uHGP[i].z);
          c *= mix(1., .35 + .65 * mx, uHGP[i].w);   /* (the hair keeps its own shading) */
          totalEmissiveRadiance += c * m * uHGK[i].w * pul * uHGNight; } }`); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|hglow' + n + (hair.length ? 'h' : ''); }; m.needsUpdate = true; }
/* HAIR GLOW: each vertex's skin weight on the Head bones (Head / HeadTop_End), as the aHGHead attribute (the clones share the geometry) */
function hairHeadAttr(sc) { sc.traverse(o => { if (!o.isSkinnedMesh || o.geometry.attributes.aHGHead) return; const SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight; if (!SI || !SW) return;
  const hb = new Set(o.skeleton.bones.map((b, i) => /Head(Top_End)?$/.test(b.name) ? i : -1).filter(i => i >= 0)), a = new Float32Array(SI.count);
  for (let i = 0; i < SI.count; i++) { let w = 0; for (let c = 0; c < 4; c++) if (hb.has(SI.getComponent(i, c))) w += SW.getComponent(i, c); a[i] = w; }
  o.geometry.setAttribute('aHGHead', new THREE.BufferAttribute(a, 1)); }); }
function hairGlowSet(f) { HAIRG.f = f; try { localStorage.setItem('santa.hairglow', String(f)); } catch (e) {} for (const m of HAIRG.mats) { const U = m.userData.hgU; if (U) for (const i of m.userData.hgHair || []) U.uHGK.value[i].w = HAIRG.k(); } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'HAIR GLOW: ' + HAIRG.f.toFixed(1) + (HAIRG.f === 1 ? ' (old: her hair unlit)' : ' (CYAN: her teal hair a glowing spot colour)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const L = [1, 1.5, 2]; hairGlowSet(L[(L.indexOf(HAIRG.f) + 1) % L.length]); l(); }); perfRow('LOOK', b); if (window.JAX) window.JAX.hairg = { HAIRG, set: hairGlowSet }; }, 0);
/* perf switch below */ const CLIPLAZY = { on: (() => { try { return localStorage.getItem('santa.cliplazy') !== '0'; } catch (e) { return true; } })(), title: ['idle', 'calm'], lazy: 0, full: 0,
  /* (1831) LOW / SAFE: the play loader builds only the PICKED hero's other clips (not every hero the wheel loaded). Perf DEBUG: LOADER CLIPS PICKED ONLY (santa.clippick) */ loadPicked: (() => { try { return localStorage.getItem('santa.clippick') !== '0'; } catch (e) { return true; } })() };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'LOADER CLIPS (LOW / SAFE): ' + (CLIPLAZY.loadPicked ? 'PICKED HERO ONLY' : 'EVERY LOADED HERO'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CLIPLAZY.loadPicked = !CLIPLAZY.loadPicked; try { localStorage.setItem('santa.clippick', CLIPLAZY.loadPicked ? '1' : '0'); } catch (er) {} l(); }); perfRow('DEBUG', b); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.CLIPLAZY = CLIPLAZY; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'HERO CLIPS ON SELECT: ' + (CLIPLAZY.on ? 'IDLE ONLY (the rest at the game load; ' + CLIPLAZY.lazy + ' lazy, ' + CLIPLAZY.full + ' completed)' : 'ALL 62 (old)') + ' -- reload'; lb(); setInterval(lb, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CLIPLAZY.on = !CLIPLAZY.on; lb(); try { localStorage.setItem('santa.cliplazy', CLIPLAZY.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
async function heroClipsFull(rec) { if (!rec || !rec.clipRest) return rec; const f = rec.clipRest; rec.clipRest = null; try { await f(); if (rec.addBuild) rec.addBuild(); if (model === rec.scene) { for (const k in rec.act) if (!act[k]) { act[k] = rec.act[k]; W[k] = rec.W[k]; } } /* (1567) the live hero: useChar copied her clips into act / W before these existed -- the animator only drives those */ CLIPLAZY.full++; } catch (e) { console.warn('hero clips', rec.def && rec.def.id, e); } return rec; }
/* (1562) HERO LOADS ONE AT A TIME: a landing, the wheel's coasting guess and a preload never parse + set up two heroes at once (each is a GLB parse, an arm
   fit and its clips: the heap's swings) */
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'HERO VARIANTS: ' + (HVAR.on ? 'ON (one card per hero; skins = models)' : 'OFF (old roster)');
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.hvar', HVAR.on ? '0' : '1'); } catch (er) {} b.textContent += ' (reloading)'; setTimeout(() => location.reload(), 250); }); perfRow('PLAYER & MOVES', b); }, 0);
const HEROQ = { p: Promise.resolve(), busy: 0 };
/* (1579) the URL the loader really fetches (the KTX2 copy when that is on) -- for the variant byte PREFETCH (HTTP cache only, nothing built) */
function heroURL(def) { let url = def.file; try { if (TEXFMT.ktx2) { const u = String(url).split('?')[0].replace(/^\.\//, ''); if (TEXFMT.set.has(u)) url = String(url).replace(/\.glb(\?|$)/, '.k2.glb$1'); } } catch (e) {} return url; }
const HVPRE = { done: new Set() };
function hvarPrefetch(defs) { for (const d of defs) { if (!d || RECS[d.id] || LOADP[d.id] || HVPRE.done.has(d.id)) continue; HVPRE.done.add(d.id); const u = heroURL(d);
  HEROQ.p = HEROQ.p.then(() => fetch(u).then(r => r.arrayBuffer()).then(() => {}, () => { HVPRE.done.delete(d.id); })); } } /* one at a time, on the hero queue: never beside a build */
function loadChar(def) {
  if (LOADP[def.id]) return selecting ? LOADP[def.id] : LOADP[def.id].then(heroClipsFull); /* (1562) outside the title: every clip */
  const src = def.clipsFrom && CHARS_ALL.find(c => c.id === def.clipsFrom);
  const run = srcRec => { HEROQ.busy++; const q = HEROQ.p.then(() => loadChar1(def, srcRec)); HEROQ.p = q.catch(() => {}).then(() => { HEROQ.busy--; }); return q; };
  const p = LOADP[def.id] = (src ? loadChar(src) : Promise.resolve(null)).then(run); p.catch(() => { delete LOADP[def.id]; }); return selecting ? p : p.then(heroClipsFull);
}
function loadChar1(def, srcRec) {
  return new Promise((ok, fail) => gltfLoader.load(def.file, gltf => {
    if (srcRec) { // (build 628) a hero wearing another's clips: sized to her head height, then her clips retargeted, her weapon joints derived
      if (def.headY) { let h = null; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => { if (!h && o.isBone && /Head$/.test(o.name)) h = o; });
        const arm = gltf.scene.children.find(o => !o.isMesh) || gltf.scene.children[0], y = h ? h.getWorldPosition(new THREE.Vector3()).y : 0;
        if (y > 1e-3 && arm) arm.scale.multiplyScalar(def.headY / y); }
      retargetClips(srcRec.srcScene, [], gltf.scene, gltf.rtCache = { lean: def.leanFix || 0 }); gltf.animations = srcRec.rawAnims; gltf.rtLazy = { src: srcRec.srcScene }; /* (902) the rest map now; each clip is retargeted in its own time slice (clipStep) */
      { let ao = def.armOut || null; if (!ao && def.armAuto !== false) { let r = null; let vc = 0; gltf.scene.traverse(o => { if (o.isMesh && o.geometry.attributes.position) vc += o.geometry.attributes.position.count; }); const ck = 'santa.aa1.' + def.id + '|' + String(def.file).split('?')[0] + '|' + vc + '|' + (def.leanFix || 0); /* (938) the arm fit is CACHED per model (its file + vertex count): ~a third of a hero's load, a freeze on the title every time a neighbour loaded */
        try { const c = JSON.parse(localStorage.getItem(ck) || 'null'); if (c && c.deg) r = c; } catch (e) {}
        if (!r) { try { const tc = srcRec.rawAnims.filter(c => ARMAUTO.clips.includes(c.name)); r = armAuto(gltf.scene, retargetClips(srcRec.srcScene, tc, gltf.scene, gltf.rtCache)); if (r && r.deg) localStorage.setItem(ck, JSON.stringify(r)); } catch (e) { console.warn('armAuto', e); } } if (r && r.deg && r.tab && r.deg.some(d => d > ARMAUTO.cap)) { r = Object.assign({}, r, { deg: r.deg.slice(), cm: (r.cm || []).slice(), capped: true }); for (let sd = 0; sd < 2; sd++) { if (r.deg[sd] <= ARMAUTO.cap || !r.tab[sd]) continue; let best = null; for (const [th, cm] of r.tab[sd]) if (th <= ARMAUTO.cap && (!best || cm > best[1] + 1e-3)) best = [th, cm]; if (best) { r.deg[sd] = best[0]; r.cm[sd] = best[1]; } } } /* (1385, Colin: Bunny's gun arm "held far out to the side") never more than ARMAUTO.cap of spread: the best clearance at or under it (her robotic forearm took the full 45 deg for 3.6 cm) */
        gltf.armAuto = r; ao = r && r.deg; } /* (ARMS HANG FREE) measured at load on the 4 test clips (retargeted once here) unless the row sets armOut */
        gltf.armOut = ao && (ao[0] || ao[1]) ? ao : null; } // applied per clip in clipStep, armMin by default (the robe's bulky cuffs: armMin false + her measured armOut)
      if (def.ribbons && WRIB.mode !== 'OFF') gltf.ribbons = ribbonBuild(gltf.scene);
      if (def.cloth || def.hairChains || def.sashChains) gltf.cloth = clothBuild(gltf.scene, def.hairChains, def.sashChains, def.bodyCols, def.bodyArms, def.chainTune); // (759) his own cloth chains: under the hips, his colliders hidden + measured // (739) her waist ribbons, cut out + re-skinned onto dynamic chains
      if (def.tubes) { gltf.tubes = tubesBuild(gltf.scene, def.tubes); tubesRigid(gltf.scene, def.tubes); if (gltf.tubes) for (const T of gltf.tubes) T.live.material = T.src.material; } // (the body's material, once tubesRigid has given it) // (rtCache: the rest map, kept for her stance poses below)
      weaponJoints(srcRec.srcScene, gltf.scene, gltf.rtCache); }
    if (!srcRec && (def.hairChains || def.sashChains)) gltf.cloth = clothBuild(gltf.scene, def.hairChains, def.sashChains, def.bodyCols, def.bodyArms, def.chainTune); /* (lane B, Santa's hat) a hero with his OWN clips gets his chains too (clothBuild ran only for borrowed-clip heroes) */
    gltf.orphans = skinOrphans(gltf.scene); // (894) verts on a bone no clip drives (PEACHES' collar on neutral_bone) re-skinned onto the body
    const rec = { def, scene: gltf.scene, act: {}, W: {}, B: {}, shoulderR: null, spine2: null };
    rec.armAuto = gltf.armAuto || null;
    wjStd(rec); if (gmStd()) for (const c of gltf.animations || []) c.tracks = c.tracks.filter(t => !/weapon_(root|tip)/.test(t.name)); /* (GUN MOUNT STANDARD) the joints on the fist axis, every hero; no clip moves them */
    { const an = Math.min(8, renderer.capabilities.getMaxAnisotropy()); gltf.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) for (const k of ['map', 'emissiveMap', 'normalMap']) if (m[k]) { m[k].anisotropy = an; m[k].needsUpdate = true; } }); } // (build 629) the heroes' maps ANISOTROPIC (was 1: a 3/4 view smeared the texture detail)
    if (CHARS_ALL.some(c => c.clipsFrom === def.id)) { rec.rawAnims = gltf.animations; rec.srcScene = skClone(gltf.scene); } // (build 628) her untouched clips + a rest-pose copy of her rig: what a borrowing hero retargets from
    rec.scene.traverse(o => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; o.userData.shKeep = 1; try { heroOneSide(o, def); } catch (e) { console.warn('[one side]', e); } }
      if (o.isBone && /RightShoulder$/.test(o.name)) rec.shoulderR = o;
      if (o.isBone && /Spine2$/.test(o.name)) rec.spine2 = o;
      if (o.isBone && /Spine$/.test(o.name)) rec.spine = o;
      if (o.isBone && /Spine1$/.test(o.name)) rec.spine1 = o;
      if (o.isBone && /(Left|Right)UpLeg$/.test(o.name)) rec[o.name.includes('Left') ? 'upL' : 'upR'] = o;
      if (o.isBone && /weapon_root_right$/.test(o.name)) rec.wR = o;
      if (o.isBone && /weapon_root_left$/.test(o.name)) rec.wL = o;
      if (o.isBone && /Head$/.test(o.name)) rec.head = o;
      { const m = o.isBone && o.name.match(/ribbon_([a-z])_(\d)$/); if (m) { rec.rib = rec.rib || {}; (rec.rib[m[1]] = rec.rib[m[1]] || [])[+m[2]] = o; } }
      if (o.isBone) { const m = o.name.match(/(Left|Right)(Arm|ForeArm|Hand)$/); if (m) rec.B[m[1] + m[2]] = o; }
    });
    // (build 93, his: "on Jax the guns point backwards or are not in his hands") JAX'S weapon_root_right came out of his rig turned the
    // other way round the hand (+90 deg about the hand's Z where hers is -90 -- measured, work/rigmeasure.mjs). Every gun is authored in
    // HER joint's frame, so his joint is held at her hand-relative transform, every frame after the mixer (WFIX).
    // (build 150, his: "she's shooting herself in the head, her upper body is turned round") the SUIT's weapon bone came out of the ARP rig ROLLED
    // 180 deg about its length vs CYBER's (measured: -X up instead of down) -- the gun sat flipped at her head and aimChest twisted the chest to
    // 'fix' it. Every frame, after the clips, the bone is turned back by `wRoll`.
    if (rec.wR && def.wRoll && !gmStd()) rec.wRoll = { q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), def.wRoll), pre: rec.wR.quaternion.clone() };
    if (rec.wR && def.id === 'jax' && !gmStd()) rec.wFix = { q: new THREE.Quaternion(0, 0, -.7071068, .7071068), p: new THREE.Vector3(.0081, .0527, .0009) };
    // (his: "The pistols are not sitting in her hand correctly. They're going THROUGH her wrists ... I lined them up perfectly"): the pack step
    // (tools/mixamo/pack.sh step 4, weaponframe --write) MOVED his weapon_root_right onto the ORIGINAL CYANIDE's hold -- 14.6 deg turned and ~6 cm
    // nearer the wrist than he set it. HIS joint, from his cybergirl_outfit_03.glb (local to RightHand, scaled by her applied scale .017655), held
    // every frame like JAX's: the guns sit exactly where he placed them. (The left gun mirrors the right, so it follows.)
    if (rec.wR && def.id === 'cyber3' && !gmStd()) rec.wFix = { q: new THREE.Quaternion(0, 0, -.7071068, .7071068), p: new THREE.Vector3(-.00915, .10477, .06006) };
    // the pickaxe mount, measured in the bind (T) pose before any clip touches it: the handle runs FORWARD through the fist
    if (rec.wR) { // a rig with WEAPON BONES: the pickaxe sits on weapon_root_right as authored (handle along the bone, out of the fist)
      rec.scene.updateMatrixWorld(true);
      const ws = rec.wR.getWorldScale(new THREE.Vector3());
      rec.pick = { bone: rec.wR, q: new THREE.Quaternion(), s: new THREE.Vector3(1 / ws.x, 1 / ws.y, 1 / ws.z), p: new THREE.Vector3() };
      { const D = wjOld2New(rec, 'Right', rec.wR); if (D) D.multiply(new THREE.Matrix4().makeScale(rec.pick.s.x, rec.pick.s.y, rec.pick.s.z)).decompose(rec.pick.p, rec.pick.q, rec.pick.s); } /* (STANDARD) as on the old joint */
    } else if (rec.B.RightHand) {
      rec.scene.updateMatrixWorld(true);
      const hq = rec.B.RightHand.getWorldQuaternion(new THREE.Quaternion());
      const want = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1));
      const ws = rec.B.RightHand.getWorldScale(new THREE.Vector3());
      rec.pick = { q: hq.invert().multiply(want), s: new THREE.Vector3(1 / ws.x, 1 / ws.y, 1 / ws.z), p: new THREE.Vector3(0, .09 / ws.y, 0) };
    }
    // THE KATANA LINE (build 151, his: "the katana needs to be rigged to the weapon bone so it swings the right way"): the katana clips are
    // Korajin's heroine's, and her sword runs along -X of HER weapon_root_right -- in her bind pose that is straight out along the arm
    // (measured: world (-.97, .14, -.18), the flat facing (-.18, .01, .98)). bake.py hands our rigs the same world motion, so a blade that
    // points that way in OUR bind pose follows her sword through every swing. (It used to stick forward out of the fist: 90 deg off.)
    if (rec.pick) { rec.scene.updateMatrixWorld(true); const bone = rec.pick.bone || rec.B.RightHand;
      const wq = bone.getWorldQuaternion(new THREE.Quaternion()); if (rec.wRoll) wq.multiply(rec.wRoll.q);
      const pw = wq.multiply(rec.pick.q), d = new THREE.Vector3(-.97, .14, -.18).normalize(), e = new THREE.Vector3(-.18, .01, .98);
      e.addScaledVector(d, -e.dot(d)).normalize(); const z = new THREE.Vector3().crossVectors(e, d);
      const want = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(e, d, z));
      rec.swordQ = pw.invert().multiply(want); }
    // THE HOLSTER (his: "a little pistol mount on her leg"): on the OUTSIDE of her right thigh at the strap, ~30% down it, barrel down, grip back --
    // measured in the bind pose and parented to RightUpLeg so it rides the leg
    if (rec.upR) {
      rec.scene.updateMatrixWorld(true);
      const kn = rec.upR.children.find(c => c.isBone && /RightLeg$/.test(c.name));
      const hip = rec.upR.getWorldPosition(new THREE.Vector3()), knee = kn ? kn.getWorldPosition(new THREE.Vector3()) : hip.clone().setY(hip.y - .42);
      const at = hip.clone().lerp(knee, HOLSTER.down).add(new THREE.Vector3(-HOLSTER.out, 0, HOLSTER.fwd)); // her right is -X in the bind pose
      // (build 723, every hero: 'placed per rig from measured thigh bone + skin bounds so it sits on the leg surface'): at the holster's height, the outermost
      // skin of the RIGHT thigh (rest-pose vertices bound mostly to RightUpLeg) -- the mount sits HOLSTER.gap outside it, and at the thigh's own front-back middle
      { let minX = Infinity, zs = 0, zn = 0; const v = new THREE.Vector3(), y0 = at.y;
        rec.scene.traverse(o => { if (!o.isSkinnedMesh || o.userData.xray || o.userData.tube) return; const sk = o.skeleton, bi = sk.bones.indexOf(rec.upR); if (bi < 0) return;
          const I = o.geometry.attributes.skinIndex, Wt = o.geometry.attributes.skinWeight, n = I.count, step = Math.max(1, Math.floor(n / 40000));
          for (let i = 0; i < n; i += step) { let w = 0; for (let j = 0; j < 4; j++) if (I.getComponent(i, j) === bi) w += Wt.getComponent(i, j); if (w < .5) continue;
            o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); if (Math.abs(v.y - y0) > .035 || v.x > hip.x) continue; if (v.x < minX) minX = v.x; zs += v.z; zn++; } });
        if (isFinite(minX) && zn > 4) { at.x = minX - HOLSTER.gap; at.z = zs / zn + HOLSTER.fwd; rec.holsterFit = { surf: +(hip.x - minX).toFixed(3), n: zn }; } }
      const wq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, .26, .97).normalize(), new THREE.Vector3(0, -.97, .26).normalize()));
      const ws = rec.upR.getWorldScale(new THREE.Vector3());
      const anchor = new THREE.Object3D(); rec.upR.add(anchor);
      anchor.position.copy(rec.upR.worldToLocal(at.clone()));
      anchor.quaternion.copy(rec.upR.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(wq));
      anchor.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
      rec.holster = anchor;
    }
    // the spine bones the code twists after the clips (chest-to-aim, aim fix, down-shot bend, breath): their REST, put back every frame
    // before the mixer runs (his, build 66: "my torso started spinning 360 over and over" -- a twist added onto last frame's twist whenever
    // the clips left a spine bone unwritten for a moment; now nothing can accumulate)
    // THE REAL CAUSE (build 79, measured on the title screen): three.js's mixer only WRITES a bone when its mixed value CHANGED since the
    // last frame. A still pose (his RPG stance) is written once and then never again -- so build 69's reset-to-REST each frame dropped her
    // arms into the T-pose (and before that, with no reset, the code's chest twists piled onto an unwritten spine: the spin). Now each
    // frame starts from the pose the CLIPS produced last frame (saved right after the mixer): if the mixer writes, its values win; if it
    // skips, the right pose is already there. Procedural twists can never accumulate, nothing can fall to rest.
    rec.spineRest = []; rec.scene.traverse(o => { if (o.isBone) rec.spineRest.push([o, o.quaternion.clone(), o.position.clone()]); }); rec.restLocal = rec.spineRest.map(e => [e[0], e[1].clone(), e[2].clone()]); /* (769) her rest, for the dance's retarget (danceAttach) */
    if (def.id === 'cyber') rec.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) glowPatch(m, { kC: 3.6, vC: .66, kM: 1.25, vM: .58, kP: .95 }); }); // (build 77: + every pink / magenta / violet surface -- the armour and robotic parts -- as a softer neon) // her mint gem lights glow + (build 73, his: 'about 40% of her should glow') her pink / magenta cyber parts as neon
    if (def.id === 'cyber2' || def.id === 'cyber3' || def.id === 'cyber4') rec.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) glowPatch(m, { kC: 3.2, vC: .62, kM: .35, vM: .7, kP: .15 }); }); // (build 143) the base lift (her armour's soft pink + the brightest lights) -- kept under the accents
    if (HERO_PAINT[def.id]) rec.scene.traverse(o => { if (o.isMesh && !o.userData.xray) for (const m of [].concat(o.material)) heroPaintPatch(m, HERO_PAINT[def.id]); }); // HERO PAINT: YELLOW's painted patches
    if (HERO_GLOW[def.id] && HERO_GLOW[def.id].some(k => k.hair)) hairHeadAttr(rec.scene); /* (HAIR GLOW) the head weights the hair key needs */
    if (HERO_GLOW[def.id]) rec.scene.traverse(o => { if (o.isMesh && !o.userData.xray) for (const m of [].concat(o.material)) heroGlowPatch(m, HERO_GLOW[def.id]); }); // HERO GLOW: her accent keys, on top
    rec.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) hitPatch(m); });
    /* (Colin: STRETCH "looks faded and blue-washed, like a haze over him" on the title) his GLB exported its one body material as alphaMode BLEND: three drew
       the whole hero in the TRANSPARENT pass (no depth write, blended over the stage) -- washed out against the backdrop. Every hero body is opaque: a material
       that came in transparent is made opaque here unless the row says keepAlpha (none does today; STRETCH is the only BLEND in models/characters) */
    rec.scene.traverse(o => { if (o.isMesh && !o.userData.xray) for (const m of [].concat(o.material)) if (m && m.map && !(m.map.image && (m.map.image.width || m.map.image.videoWidth))) { m.map = null; if (m.color) m.color.setHex(0x9a8c80); m.needsUpdate = true; console.warn('hero map missing:', def.id); } }); /* (R0-H4 V2) a hero map that never decoded: a visible base colour, not a black shell */
    if (!def.keepAlpha) rec.scene.traverse(o => { if (o.isMesh && !o.userData.xray) for (const m of [].concat(o.material)) if (m && m.transparent && m.opacity >= .99) { m.transparent = false; m.depthWrite = true; m.opacity = 1; m.needsUpdate = true; } }); // (build 175) the hit flash
    if (/^cyber/.test(def.id)) rec.scene.traverse(o => { if (o.isMesh && !o.userData.xray) for (const m of [].concat(o.material)) heroHuePatch(m, def.hue || 'pink'); }); // HERO HUE: every heroine (her own band: def.hue)
    { rec.scene.updateMatrixWorld(true); const qi = rec.scene.getWorldQuaternion(new THREE.Quaternion()).invert(); rec.restMQ = new Map(); rec.scene.traverse(o => { if (o.isBone) rec.restMQ.set(o.name, qi.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion()))); }); } // (build 189) bind pose, model space
    rec.headRest = []; rec.scene.traverse(o => { if (o.isBone && /(Neck|Head)$/.test(o.name)) rec.headRest.push([o, o.quaternion.clone()]); }); // (build 629) the title idle's head, lifted toward rest (08 TQ.head)
    rec.mixer = new THREE.AnimationMixer(rec.scene);
    // (902, his: 'it kind of waits every time a new character comes up') the clip setup (the katana mirror, seam blends, the halves + actions: ~2/3 of a
    // hero's load, measured) is TIME-SLICED: CLIPSLICE.ms of it per slice, then the frame goes on -- no ~200 ms freeze on a hero's arrival
    const clipStep = async name => {
      let c = gltf.animations.find(a => a.name === name);
      if (!c) { console.warn(def.id, 'missing clip', name); return; }
      if (gltf.rtLazy) { c = retargetClips(gltf.rtLazy.src, [c], gltf.scene, gltf.rtCache)[0]; if (gltf.armOut) armSpread(gltf.scene, [c], gltf.armOut, def.armMin !== false); } // (902) retargeted here, one clip a step
      const full = stripRootXZ(MIRROR.on && MIRROR.test(name) ? await mirrorClip(gltf.scene, c) : c, name === 'flip' || name === 'float'); // (build 169) katana clips mirrored: the left arm leads
      if (LOOPS.idle.includes(name)) seamBlend(full, BLEND.seamIdle); else if (LOOPS.loop.includes(name) || name.startsWith('run_') || name.startsWith('legs_') || name.startsWith('p_')) seamBlend(full, BLEND.seamLoop);
      if (STRELAX.on && STRELAX.re.test(name) && rec.restLocal && rec.def.stanceRelax !== false) try { danceRelax(rec, full, ['Left'], DRELAX.curl, 0); } catch (e) {} /* (1385) the stance clips' off hand: the relaxed curl, fingers only */
      const half = (keep, tag) => { const h = full.clone(); h.name = name + tag; h.tracks = h.tracks.filter(t => keep(LOWER.test(t.name))); return h; };
      const pair = { lo: rec.mixer.clipAction(half(lo => lo, '|lo')), up: rec.mixer.clipAction(half(lo => !lo, '|up')) };
      for (const a of [pair.lo, pair.up]) {
        a.play(); a.setEffectiveWeight(0); a.timeScale = 0;
        if (['jump', 'flip', 'roll', 'land', 'chop', 'sweep', ...MELCLIPS].includes(name)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
      }
      rec.act[name] = pair; rec.W[name] = { lo: 0, up: 0 }; (rec.full || (rec.full = {}))[name] = full;
        };
    const rest = () => {
    rec.W.idle = { lo: 1, up: 1 };
    // HIS POSES (build 57: posed in Cinema 4D on this skeleton, tools/poses_glb.mjs -> *_poses.glb): pose_pistol / pose_rpg, one frame each,
    // whole-body stances. And the Mixamo gun clips as ADDITIVE motion (each clip's change from its own first frame), laid on top of his
    // pose at POSE.add so it sways / breathes / runs without losing his silhouette.
    const done = () => { if (gltf.cloth) { rec.cloth = gltf.cloth; rec.ribbons = gltf.cloth; /* (ribStat reads its edges) */ } if (gltf.ribbons) rec.ribbons = gltf.ribbons; if (def.skins) skinApply(rec, skinIdx(def.id)); skinFind(rec); /* (SKIN DROP-IN) images/skins/<id>/ */ /* (722) the hero's saved skin, preloaded */ xrayChar(rec); if (gltf.tubes) { rec.tubes = gltf.tubes; for (const T of rec.tubes) { /* (752) the live tubes share the BODY's own material (its whole patch chain: map, glow, hue, look) -- a clone lost the chain and drew grey; the
      pulse rides that material, gated per vertex (aT: the tube index on the tubes, -1 on the body) */ const bm = T.src.material; rec.scene.traverse(o => { if (o.isMesh && o.material === bm && !o.geometry.attributes.aT) { const nn = o.geometry.attributes.position.count; o.geometry.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(nn).fill(-1), 1)); o.geometry.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(nn), 1)); } });
      if (!bm.userData.tubeP) { bm.userData.tubeP = 1; tubePulsePatch(bm); } T.live.material = bm; rec.scene.add(T.live); } } if (def.id === 'roach' && TUBEGLOW.apply) setTimeout(TUBEGLOW.apply, 0); /* (706) the ROACH GLOW switch's state on his freshly loaded materials */ RECS[def.id] = rec; danceAttach(rec); if (typeof skcAttach === 'function' && (/[?&]sb=arena\b/.test(location.search) || (typeof ARN !== 'undefined' && ARN.on))) skcAttach(rec); /* (1646) + arrived through the Construct's gate */ /* (05z) the skate clips, where she has blades */ ok(rec); }; // (686) the live tubes ride the model (added after the clips / x-ray twins are made)
    if (!def.poses) { done(); return; }
    // (build 660) HIS OWN STANCE CLIPS (def.stance: { pose_pistol: url, ... }): Mixamo clips made on HER body (his FBX, converted once by work/rh/conv.mjs with
    // retargetClips onto her rig -> a three AnimationClip JSON), in place of CYANIDE's retargeted pose; they LOOP (rec.loopPose)
    const stance = def.stance ? Promise.all(Object.entries(def.stance).map(([n, u]) => fetch(u).then(r => r.json()).then(j => { const c = THREE.AnimationClip.parse(j); c.name = n; return c; }).catch(() => null))) : Promise.resolve([]);
    gltfLoader.load(def.poses, pg => stance.then(own => {
      if (srcRec) pg.animations = retargetClips(srcRec.srcScene, pg.animations, rec.scene, gltf.rtCache);
      for (const c of own) if (c) { pg.animations = pg.animations.filter(a => a.name !== c.name).concat(seamBlend(c, BLEND.seamIdle)); (rec.loopPose = rec.loopPose || {})[c.name] = true; } // (build 639, his: 'when you press fire he SHRINKS, really flat'): her stance poses carry HER bones' translations -- on his cm-unit bones every bone collapsed to ~1/50; retargeted like the clips (rotations only)
      for (const c of pg.animations) {
        c.tracks = c.tracks.filter(t => !/Hips\.position$/.test(t.name) && !(gmStd() && /weapon_(root|tip)/.test(t.name)) && !!rec.scene.getObjectByName(t.name.slice(0, t.name.lastIndexOf('.')))); /* (build 628) only bones this rig has (ROBOTHEAD wears her poses: no ribbons) */
        if (c.name === 'throw' && rec.restLocal) try { danceRelax(rec, c, ['Left'], DRELAX.open, DRELAX.openWrist); } catch (e) {} /* (1345) the throw's off hand: OPEN, a guiding hand (every hero) */
        const half = (keep, tag) => { const h = c.clone(); h.name = c.name + tag; h.tracks = h.tracks.filter(t => keep(LOWER.test(t.name))); return h; };
        const pair = { lo: rec.mixer.clipAction(half(lo => lo, '|lo')), up: rec.mixer.clipAction(half(lo => !lo, '|up')) };
        for (const a of [pair.lo, pair.up]) { a.play(); a.setEffectiveWeight(0); a.timeScale = 0; }
        rec.act[c.name] = pair; rec.W[c.name] = { lo: 0, up: 0 };
      }
      rec.poses = { pistol: !!rec.act.pose_pistol, rpg: !!rec.act.pose_rpg, rifle: !!rec.act.pose_rifle }; rec.add = {}; rec.addW = {};
      rec.addBuild = () => { for (const n of [...POSE.addPistol, ...POSE.addRpg]) { const A = rec.act[n]; if (!A || rec.add[n]) continue; /* (1562) re-run once the lazy clips exist */
        const ac = THREE.AnimationUtils.makeClipAdditive(A.up.getClip().clone(), 0); ac.name = n + '|add';
        const a = rec.mixer.clipAction(ac); a.blendMode = THREE.AdditiveAnimationBlendMode; a.play(); a.setEffectiveWeight(0); a.timeScale = 0; rec.add[n] = a; rec.addW[n] = 0;
        /* (Colin: "running forward shooting straight, her MINIGUN goes 90 deg LEFT") the LONG-GUN copy: the same run motion WITHOUT the arm / hand tracks -- the
           rifle pose alone holds the gun on her aim; the run's arm swing (and a strafe blend's) swung the two-handed gun 40-110 deg off it (08 LGADD) */
        if (POSE.addRpg.includes(n)) { const al = ac.clone(); al.name = n + '|addL'; al.tracks = al.tracks.filter(t => !/(Shoulder|Arm|Hand|Thumb|Index|Middle|Ring|Pinky)/.test(t.name));
          const b = rec.mixer.clipAction(al); b.blendMode = THREE.AdditiveAnimationBlendMode; b.play(); b.setEffectiveWeight(0); b.timeScale = 0; (rec.addL = rec.addL || {})[n] = b; (rec.addLW = rec.addLW || {})[n] = 0; } } }; rec.addBuild();
      done();
    }), undefined, () => done());
    };
    /* (1562, his title deaths: the JS heap swung to 117-256 MB flipping heroes -- each landing built all 62 clip pairs: retarget, mirror, seam, two halves +
       actions) CLIP LAZY: on the select screen only CLIPLAZY.title are built (the title plays idle + its own dance); the rest are built when the hero is first
       needed in play (heroClipsFull: the play loader, or loadChar outside the title), time-sliced the same way. Perf PERFORMANCE: HERO CLIPS ON SELECT. */
    const CL = def.extraClips ? CLIPS.concat(def.extraClips.filter(n => gltf.animations.some(a => a.name === n))) : CLIPS; /* (Santa) a hero's own extra clips (def.extraClips) */ const lazy = CLIPLAZY.on && selecting, first = lazy ? CL.filter(n => CLIPLAZY.title.includes(n)) : CL, later = lazy ? CL.filter(n => !CLIPLAZY.title.includes(n)) : [];
    const sliced = async L => { let t0 = performance.now(); for (const name of L) { await clipStep(name); if (CLIPSLICE.on && performance.now() - t0 > CLIPSLICE.ms) { await clipYield(); t0 = performance.now(); } } };
    if (later.length) { rec.clipRest = () => sliced(later); CLIPLAZY.lazy++; }
    (async () => { await sliced(first); rest(); })().catch(e => { console.warn(def.id, 'clip setup', e); fail(e); });
  }, undefined, fail));
}
let charId = null;
function useChar(id) {
  const rec = RECS[id]; if (!rec) return; if (!selecting && rec.clipRest) heroClipsFull(rec); /* (1562) a title-loaded hero used in play: her other clips now */
  if (model) model.removeFromParent(); // from the world OR the select stage (it used to stay on the stage: two characters at once)
  model = rec.scene; mixer = rec.mixer; shoulderR = rec.shoulderR; spine2 = rec.spine2;
  for (const o of [act, W, B]) for (const k in o) delete o[k];
  Object.assign(act, rec.act); Object.assign(W, rec.W); Object.assign(B, rec.B);
  (selecting ? selRoot : root).add(model); if (selecting) try { heroStageFix(model); } catch (e) {} /* (quit fix) PLAYER HI-RES left her on its layer 5 after play: the stage camera draws layer 0 -- every hero put on the stage is back on 0 */
  if (rec.pick && B.RightHand) { (rec.pick.bone || B.RightHand).add(pick); pick.quaternion.copy(rec.pick.q); pick.scale.copy(rec.pick.s); pick.position.copy(rec.pick.p); }
  swordPivot.quaternion.copy(rec.swordQ || _ID); // (build 151) the blade on the heroine's katana line
  charId = id; try { localStorage.setItem('santa.char', id); } catch (e) {} if (selecting) try { plCardPre(id); } catch (e) {} /* (1588) her loading card, fetched + decoded on the pick */
  selName.textContent = (selecting && HVAR.lead[id] ? CHARS_ALL.find(c => c.id === HVAR.lead[id]) || rec.def : rec.def).name; /* (1579) a variant shows its HERO's name (+ the hero's name card) */
}

// ---------------------------------------------------------------- THE SELECT STAGE: its own little sky world (the icon's world)
// He stands on a floating voxel island with a glow ring; more grass-topped islands hang at three depths (one with a waterfall), a
// striped balloon drifts behind, big soft clouds cross a warm golden sky, a few cubes orbit him. Own lights; rendered instead of
// the game scene while `selecting`.
const stage = new THREE.Scene();
const TFLASH = new THREE.PointLight(0xffb070, 0, 4, 2); stage.add(TFLASH); /* (1195) the title robot's blast flash: ALWAYS in the stage (intensity 0) -- a light ADDED at the blast changed the light count and recompiled every lit material on the spot (his 'it always freezes as he shoots the bot') */
var stageSky = null;
stage.environment = scene.environment; stage.environmentIntensity = .35;
stage.fog = new THREE.Fog(0x241032, 40, 160); // (build 169) NIGHT, like the loading art
const selRoot = new THREE.Group(); stage.add(selRoot);
const stageAnim = [];
const STAGEL = { game: [], key: null }; // (build 629) the stage's own lights, for the TITLE LIGHT switch (08_select TQ)
// POWER JACKED (his title, build 75): the stage is the game's own NIGHT-CYBER world -- an indigo sky with a magenta horizon, drifting cyan /
// magenta aurora and stars; floating islands of the kit's purple stone with glowing cells and orange caps; a glowing cyan waterfall; a
// huge neon ring turning behind her; cyan / magenta motes. Lit like a poster: a cool key, a hard cyan rim, a magenta fill.
{
  const skyU = { uT: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float uT; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      void main(){ float y = vP.y, az = atan(vP.x, vP.z);
        vec3 top = vec3(.01, .008, .04), mid = vec3(.07, .02, .12), hor = vec3(.5, .08, .36); // (build 169: deep NIGHT, a magenta horizon -- the loading art)
        vec3 c = mix(hor, mid, smoothstep(-.22, -.02, y)); c = mix(c, top, smoothstep(-.02, .45, y)); // (build 169) the horizon glow sits LOW: her camera looks almost level
        c += vec3(1., .3, .75) * .3 * pow(max(0., dot(vP, normalize(vec3(-.4, .12, -.9)))), 8.); // a magenta moon-glow, back-left
        c += vec3(.25, .9, 1.) * .12 * exp(-abs(y + .02) * 18.);                                   // a thin cyan horizon line
        for (int i = 0; i < 3; i++) { float fi = float(i);                                         // the aurora: drifting curtains
          float band = y - (.1 + .1 * fi) - .06 * sin(az * (2. + fi) + uT * (.12 + fi * .05) + fi * 2.);
          float a = exp(-band * band * 260.) * (.55 + .45 * sin(az * 9. - uT * .7 + fi * 4.)) * smoothstep(-.05, .2, y);
          c += (i == 1 ? vec3(1., .3, .8) : vec3(.3, 1., .9)) * a * .22; }
        vec2 g = vec2(az * 40., y * 40.); float st = step(.985, h(floor(g))) * smoothstep(-.02, .3, y) * .9 * (.6 + .4 * sin(uT * 3. + h(floor(g)) * 40.));
        c += vec3(st);
        gl_FragColor = vec4(c, 1.); }` }));
  stage.add(sky); stageSky = sky; stageAnim.push(t => { skyU.uT.value = t; sky.position.copy(camera.position); }); // (build 169) centred on the camera, so its horizon IS the horizon
  const hemi = new THREE.HemisphereLight(0x8a6cff, 0x1a0820, .45); stage.add(hemi);
  const key = new THREE.DirectionalLight(0xffd0f0, 1.9); key.position.set(-3, 6, 5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 20 }); key.shadow.bias = -.0005;
  const rim = new THREE.DirectionalLight(0x6ff4ff, 2.6); rim.position.set(3, 4, -5);
  const fill = new THREE.DirectionalLight(0xff3ad2, .8); fill.position.set(4, 1, 3);
  stage.add(key, rim, fill); STAGEL.game = [[hemi, .45], [key, 1.9], [rim, 2.6], [fill, .8]]; STAGEL.key = key; // (build 629) the TITLE LIGHT switch (08 TQ) fades these against the studio rig
  // islands: the kit's stone (purple-grey caps, darker below), some cells glowing, orange corner caps
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const vox = new THREE.InstancedMesh(bevTag(cube.clone()), new THREE.MeshStandardMaterial({ roughness: .85 }), 6000);
  vox.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(6000 * 3), 3);
  const glow = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ toneMapped: false }), 800);
  glow.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(800 * 3), 3);
  vox.castShadow = vox.receiveShadow = true; let nv = 0, ng = 0;
  const M = new THREE.Matrix4(), C = new THREE.Color(), GC = [new THREE.Color(.15, 1.25, 1.5), new THREE.Color(1.5, .3, 1.15), new THREE.Color(1.5, .85, .18)];
  const put = (x, y, z, sz, hex, amt = .06, glowP = 0) => {
    if (glowP && Math.random() < glowP && ng < 800) { M.makeScale(sz * .96, sz * .96, sz * .96).setPosition(x, y, z); glow.setMatrixAt(ng, M); glow.setColorAt(ng, GC[Math.floor(Math.random() * 3)]); ng++; return; }
    if (nv >= 6000) return; M.makeScale(sz * .985, sz * .985, sz * .985).setPosition(x, y, z); vox.setMatrixAt(nv, M); C.setHex(hex).offsetHSL(0, 0, (Math.random() - .5) * amt * 2); vox.setColorAt(nv, C); nv++; };
  function island(cx, cy, cz, r, sz, depth, bumps = true) {
    for (let x = -r; x <= r; x += sz) for (let z = -r; z <= r; z += sz) {
      const d = Math.hypot(x, z); if (d > r) continue;
      const edge = 1 - d / r, h = Math.max(1, Math.round((edge * depth + Math.random() * depth * .35) / sz));
      put(cx + x, cy, cz + z, sz, d > r - sz * 1.2 && Math.random() < .3 ? 0xe0961c : 0x7a6a82, .07, bumps ? .03 : 0);
      if (bumps && Math.random() < .1 && edge > .25) put(cx + x, cy + sz, cz + z, sz, Math.random() < .3 ? 0xe0961c : 0x6f6175);
      for (let k = 1; k <= h; k++) put(cx + x, cy - k * sz, cz + z, sz, k < 2 ? 0x5f5368 : k < h * .6 ? 0x4a4052 : 0x2e2836, .06, .025);
    }
  }
  island(0, -1.75, 0, 2.3, .5, 3.5, false);                 // the rock her pedestal stands on
  // THE HERO PEDESTAL (his concept, build 82): a ten-sided platform of the kit's stone -- a painted tile top with a cyan glow trim, an orange
  // band, a hazard-striped skirt with glowing side lights, a front step with the bunny glowing in it
  { const M = kitMats(), ped = new THREE.Group(); stage.add(ped);
    const cyl = (r0, r1, h, y, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 10), m); o.position.y = y; o.castShadow = o.receiveShadow = true; ped.add(o); return o; };
    cyl(1.55, 1.6, .16, -.08, M.tile); cyl(1.74, 1.86, .66, -.49, M.stone); cyl(1.78, 1.78, .1, -.26, M.orange); cyl(2.05, 2.25, .45, -1.02, M.stone);
    const glow = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
    const trim = new THREE.Mesh(new THREE.TorusGeometry(1.6, .022, 6, 60), glow(0x36f4ff, 1.8)); trim.rotation.x = Math.PI / 2; trim.position.y = -.005; ped.add(trim);
    const trim2 = new THREE.Mesh(new THREE.TorusGeometry(2.08, .02, 6, 60), glow(0xff3ad2, 1.6)); trim2.rotation.x = Math.PI / 2; trim2.position.y = -.79; ped.add(trim2);
    const haz = canvasTex(128, 32, (g, w, h) => { g.fillStyle = '#1c1820'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2a11c'; for (let x = -32; x < w; x += 24) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 12, h); g.lineTo(x + 24, 0); g.lineTo(x + 12, 0); g.fill(); } });
    for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * 6.283, s = new THREE.Mesh(new THREE.PlaneGeometry(.62, .16), new THREE.MeshStandardMaterial({ map: haz, roughness: .7 }));
      s.position.set(Math.sin(a) * 1.81, -.52, Math.cos(a) * 1.81); s.rotation.y = a; s.rotation.x = -.08; ped.add(s);
      const l = new THREE.Mesh(new THREE.BoxGeometry(.14, .1, .04), glow(i % 2 ? 0xffa030 : 0x36f4ff, 2)); l.position.set(Math.sin(a + .31) * 1.84, -.68, Math.cos(a + .31) * 1.84); l.rotation.y = a + .31; ped.add(l); }
    const step = new THREE.Mesh(cbox(1.3, .32, .62, .05), M.stone); step.position.set(0, -.62, 2.05); step.castShadow = step.receiveShadow = true; ped.add(step);
    const bun = new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), new THREE.MeshBasicMaterial({ map: M.cloth.map, color: new THREE.Color(1.6, 1.4, 1.6), toneMapped: false }));
    bun.position.set(0, -.62, 2.365); ped.add(bun);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.1, .04, .5), M.orange); plate.position.set(0, -.44, 2.05); ped.add(plate); }
  // FRAMING (his concept): stone arches and pillars with bunny banners either side, blossom trees, a second waterfall
  { const fr = new THREE.Group(); stage.add(fr); const place = (id, x, y, z, ry, sc = 1) => { const g = kitBuild(id); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(sc); fr.add(g); return g; };
    place('arch', -3.3, -1.6, -3.8, .7, 1.25); place('arch', 3.5, -1.6, -4.6, -.7, 1.25); // edging the portrait view
    place('bridge', -7.2, .4, -7.5, .55, 1.3); place('bridge', 7.6, .4, -8.5, -.55, 1.3);
    for (const [x, z, r] of [[-1.95, -.9, .3], [2.15, -1.4, -.3]]) { place('pillar', x, -1.6, z, r, 1.5); place('banner', x, -1.25, z + .42, r, 1.1); }
    place('lantern', -1.95, 1.6, -.7, .3); place('lantern', 2.15, 1.6, -1.2, -.3);
    stageAnim.push((t) => kitTick(fr, t, 1 / 60));
    // blossom trees: a painted trunk and a canopy of soft pink balls
    const pinkM = new THREE.MeshStandardMaterial({ color: 0xff7cc4, roughness: 1, emissive: 0x5a1038, emissiveIntensity: .6 }), pinkM2 = new THREE.MeshStandardMaterial({ color: 0xffa2d6, roughness: 1, emissive: 0x5a1038, emissiveIntensity: .5 });
    const ballG = new THREE.IcosahedronGeometry(1, 1);
    const tree = (x, y, z, s) => { const t = new THREE.Group(); t.position.set(x, y, z); t.scale.setScalar(s); fr.add(t);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(.12, .22, 2.4, 7), kitMats().wood); tr.position.y = 1.2; tr.rotation.z = .12; t.add(tr);
      for (let i = 0; i < 11; i++) { const b = new THREE.Mesh(ballG, i % 3 ? pinkM : pinkM2); b.position.set(rand(-1.1, 1.1), 2.6 + rand(-.3, .7), rand(-.8, .8)); b.scale.setScalar(rand(.45, .85)); b.castShadow = true; t.add(b); }
      stageAnim.push(tt => { t.rotation.z = Math.sin(tt * .7 + x) * .015; }); return t; };
    tree(-3.6, -1.4, -2.2, 1.05); tree(3.9, -1.2, -3.2, 1.15); tree(-9, 1.5, -12, 1.4); tree(10.5, 2.5, -15, 1.3); tree(-15, 7, -25, 1.5);
  }
  const far = [[-7, 1.5, -9, 2.5, .5, 4], [8.5, 3.5, -14, 3, .5, 5], [-15, 6, -26, 4.5, 1, 7], [17, -1, -22, 3.5, 1, 6],
    [-16, 12, -40, 6, 1, 9], [24, 10, -44, 5, 1, 8], [-28, 2, -40, 5, 1, 8], [4, -6, -18, 2.5, .5, 4]];
  for (const f of far) island(...f);
  // a ruined tower with glowing windows on one far island
  for (let y = 0; y < 9; y++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (!(y > 6 && Math.random() < .5)) put(-15 + dx, 7 + y, -26 + dz, 1, y % 3 === 0 ? 0xe0961c : 0x6f6175, .06, .14);
  vox.count = nv; glow.count = ng; selRoot.parent.add(vox, glow);
  // the waterfall: glowing cyan, scrolling
  const ft = canvasTex(32, 128, (g, w, hh) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, hh); for (let i = 0; i < 60; i++) { g.globalAlpha = .3 + Math.random() * .6; g.fillStyle = Math.random() < .3 ? '#e8ffff' : '#36f4ff'; g.fillRect(Math.random() * w, Math.random() * hh, 1 + Math.random() * 3, 10 + Math.random() * 40); } });
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(1, 3);
  const fallMat = new THREE.MeshBasicMaterial({ map: ft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color(1.4, 1.6, 1.8) });
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 14), fallMat); fall.position.set(8.5 - 3, 3.5 - 7, -14 + .2); stage.add(fall);
  stageAnim.push(t => { ft.offset.y = t * 1.4; });
  // the glow ring at her feet: cyan with a magenta pulse
  const ringM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2.2, 2.6), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const r = RFX.single('mark', { tint: [1, 1.1, 1.1] }); r.u = 1; r.scale.setScalar(.74); r.rotation.x = -Math.PI / 2; r.position.y = .02; stage.add(r); /* (build 449) the shared ring (03c) */
  const ring2M = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .4, 1.9), transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const r2 = RFX.single('pulse'); r2.scale.setScalar(1.25); r2.rotation.x = -Math.PI / 2; r2.position.y = .02; stage.add(r2);
  stageAnim.push(t => { r.u = .75 + Math.sin(t * 2.2) * .25; r2.u = (t * .35) % 1; RFX.mat.uniforms.uT.value = t; });
  // the big neon ring in the sky behind her, slowly turning
  const halo = new THREE.Group();
  for (const [rad, tube, col] of [[11, .22, new THREE.Color(1.6, .3, 1.3)], [12.2, .1, new THREE.Color(.2, 1.4, 1.7)]]) halo.add(new THREE.Mesh(new THREE.TorusGeometry(rad, tube, 8, 96), new THREE.MeshBasicMaterial({ color: col, toneMapped: false, fog: false })));
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.9, .9, .9), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, .9, .2), toneMapped: false, fog: false })); const a = i / 12 * 6.283; m.position.set(Math.cos(a) * 11.6, Math.sin(a) * 11.6, 0); halo.add(m); }
  halo.position.set(2, 9, -55); stage.add(halo);
  stageAnim.push(t => { halo.rotation.z = t * .06; halo.rotation.y = Math.sin(t * .1) * .15; });
  // dim violet clouds drifting
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: 0x4a2470, transparent: true, opacity: .35, depthWrite: false, fog: false })); // (build 169) night clouds
    const x0 = rand(-50, 50), y = rand(-6, 10), z = rand(-60, -25), sc = rand(10, 22);
    c.scale.set(sc * 1.8, sc, 1); c.position.set(x0, y, z); stage.add(c);
    stageAnim.push(t => { c.position.x = ((x0 + t * 1.2 + 60) % 120) - 60; });
  }
  // a few glowing cubes orbiting behind her
  // each face samples one tile of the painted block atlas (2 x 2: stone | brick / rock | metal), the same inset the world's blocks use
  function stageCubeGeo(i) { const g = new THREE.BoxGeometry(.16, .16, .16), uv = g.attributes.uv, k = i % 4, ox = (k % 2) * .5, oy = (1 - Math.floor(k / 2)) * .5;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, ox + .008 + uv.getX(j) * .484, oy + .008 + uv.getY(j) * .484); return g; }
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(stageCubeGeo(i), new THREE.MeshBasicMaterial({ map: BLOCKTEX, color: GC[i % 3].clone().multiplyScalar(.5 / .31), toneMapped: false })); // under the bloom threshold: crisp, not blobs; (build 208, his: "the cubes are flat -- why aren't they textured?") the game's painted block atlas, tinted
    stage.add(m);
    const a0 = i / 7 * Math.PI * 2, rad = rand(1.3, 2.1), y0 = rand(.3, 2.2), sp = rand(.25, .45);
    stageAnim.push(t => { const a = a0 + t * sp; m.position.set(Math.cos(a) * rad, y0 + Math.sin(t * 1.3 + i) * .15, Math.sin(a) * rad * .55 - 1.1); m.rotation.set(t * .7 + i, t * .9, 0); });
  }
  // motes: cyan and magenta
  const mc = new Float32Array(160 * 3); for (let k = 0; k < 160; k++) { const c = k % 2 ? [.2, 1.6, 1.8] : [1.8, .4, 1.4]; mc.set(c, k * 3); }
  const mg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 160 * 3 }, (_, k) => k % 3 === 1 ? rand(0, 4.5) : rand(-5, 5)), 3));
  mg.setAttribute('color', new THREE.BufferAttribute(mc, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ vertexColors: true, size: .04, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  stage.add(motes);
  stageAnim.push(t => { motes.rotation.y = t * .05; motes.position.y = Math.sin(t * .3) * .2; });
}
let stageT = 0;
// HIS TITLE BACKDROP (his placeholder painting, images/title_bg.webp): the stage's own sky, clouds, floating islands, trees, waterfall and
// halo are hidden; the painting fills the screen behind her (cover-fit, re-fit when the screen's shape changes); her pedestal, its rings, the
// orbiting cubes and the motes stay. STAGEBG.on = false brings the old 3-D backdrop back.
const STAGEBG = { on: true, tex: null, asp: 0, pedW: 3.4, pedY: 0, pedK: [.52, .58], pedBack: .35 }; // (build 411) pedK: the pad's size [tall, wide] (was 1 / .8)
function stageBgTick() { if (!STAGEBG.on) return;
  if (!STAGEBG.tex) { STAGEBG.tex = texL.load('./images/title_bg.webp?v=' + BUILD, t => { STAGEBG.asp = 0; }); STAGEBG.tex.colorSpace = THREE.SRGBColorSpace; stage.background = STAGEBG.tex; stage.fog = null;
    stage.children.forEach((c, i) => { const keep = c === selRoot || c.isLight || c.isPoints || (c.isMesh && !c.isInstancedMesh && c.geometry && c.geometry.type === 'BoxGeometry'); if (!keep) c.visible = false; });
    // HIS PEDESTAL (images/title_pedestal.webp): a camera-facing card she stands on -- its deck oval (23.6 % down the image) at her feet, set a
    // little behind her so she draws in front of it; it replaces the old 3-D pedestal + floor rings
    const pt = texL.load('./images/title_pedestal.webp?v=' + BUILD); pt.colorSpace = THREE.SRGBColorSpace;
    const W = STAGEBG.pedW, H = W / 3.97, pm = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    pm.geometry.translate(0, -(.5 - .268) * H, 0); /* (build 419) the deck oval's centre measured at 26.8 % down the art (inner ring 461..935 x 61..128 px) */ pm.renderOrder = -1; stage.add(pm); STAGEBG.ped = pm; }
  if (STAGEBG.ped) { // (build 411: every orientation; his "SHRINK the PAD ... they all need to look like they're actually STANDING on it") // (build 208, his: "on desktop the ground pad is tilted and she doesn't look like she's standing on it"): on wide
    // screens the card lies FLAT TO THE SCREEN (the camera's own turn, so the off-centre view no longer shears it) and its deck oval sits on the
    // line from the camera through her feet, .45 m past them -- the painted deck lands exactly under her feet, drawn behind her
    const p = STAGEBG.ped, f = selRoot.getWorldPosition(new THREE.Vector3()), c = camera.position, v = f.clone().sub(c), d = v.length() || 1;
    p.position.copy(c).addScaledVector(v, (d + STAGEBG.pedBack) / d); p.quaternion.copy(camera.quaternion); p.scale.setScalar(STAGEBG.wide ? STAGEBG.pedK[1] : STAGEBG.pedK[0]); }
  else if (STAGEBG.ped) { const p = STAGEBG.ped, f = selRoot.getWorldPosition(new THREE.Vector3()), c = camera.position, dx = c.x - f.x, dz = c.z - f.z, d = Math.hypot(dx, dz) || 1;
    p.position.set(f.x - dx / d * .45, f.y + STAGEBG.pedY, f.z - dz / d * .45); p.rotation.set(0, Math.atan2(dx, dz), 0); p.scale.setScalar(1); }
  { const wide = innerWidth > innerHeight; if (wide !== STAGEBG.wide) { STAGEBG.wide = wide; STAGEBG.asp = 0; // (build 192) his WIDE painting on landscape / desktop, the tall one on phones
      const t = texL.load('./images/' + (wide ? 'title_bg_wide' : 'title_bg') + '.webp?v=' + BUILD, () => { STAGEBG.asp = 0; }); t.colorSpace = THREE.SRGBColorSpace; STAGEBG.tex = t; stage.background = t; } }
  const img = STAGEBG.tex.image; if (!img || !img.width) return; const sa = innerWidth / innerHeight; if (Math.abs(sa - STAGEBG.asp) < 1e-3) return; STAGEBG.asp = sa;
  const ia = img.width / img.height, T = STAGEBG.tex; T.matrixAutoUpdate = true; T.repeat.set(1, 1); T.offset.set(0, 0);
  if (sa > ia) { const k = ia / sa; T.repeat.set(1, k); T.offset.set(0, (1 - k) * .5); } else { const k = sa / ia; T.repeat.set(k, 1); T.offset.set((1 - k) * .5, 0); } }
function updateStage(dt) { stageT += dt; for (const f of stageAnim) f(stageT); stageBgTick(); }
stage.add(launcher); // the launcher starts on the stage with him
/* ONE-SIDED HEROES (Dec 24, speed): their files say 'two-sided', so the inside of the body was worked out pixel by pixel at his full sharpness: 12 % of the whole frame. The body is
   drawn from outside only now. Where the skin is OPEN (scarf ends, leaves, a hem: an edge with one triangle on it) the triangles within HONES.rings of that edge get a turned-round copy,
   so nothing you can look behind goes missing. Only heroes looked at from ten sides are on the list (Santa, the red elf: at most .13 % of him differs). Not the brown elf: the lining of her
   cape went missing. A NEW hero file: check it, then add it. santa.oneside=0 = the old way */
const HONES = { on: (() => { try { return localStorage.getItem('santa.oneside') !== '0'; } catch (e) { return true; } })(), rings: 2, grid: 2e4, n: [],
  ok: { santa: 10690, elf_red: 10072 } };   /* hero id: triangles of the file that was looked at; another file = two-sided again until it is checked */
function heroOneSide(o, def) { const m = o.material, g = o.geometry, I = g && g.index; if (!HONES.on || !def || !o.isSkinnedMesh || !I || Array.isArray(m) || m.side !== THREE.DoubleSide || m.transparent || Object.keys(g.morphAttributes || {}).length || (!g.userData.hones && I.count / 3 !== HONES.ok[def.id])) return;
  if (!g.userData.hones) { const P = g.attributes.position, n = I.count, nv = P.count, id = new Uint32Array(nv), W = new Map(), q = v => Math.round(v * HONES.grid) + 65536;
    for (let i = 0; i < nv; i++) { const k = (q(P.getX(i)) * 131072 + q(P.getY(i))) + '_' + q(P.getZ(i)); let w = W.get(k); if (w === undefined) W.set(k, w = i); id[i] = w; }
    const E = new Map(), near = new Uint8Array(nv), fl = new Uint8Array(n / 3);
    for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) { const a = id[I.getX(i + k)], b = id[I.getX(i + (k + 1) % 3)]; if (a === b) continue; const e = a < b ? a * nv + b : b * nv + a; E.set(e, (E.get(e) || 0) + 1); }
    for (const [e, c] of E) if (c === 1) { near[Math.floor(e / nv)] = 1; near[e % nv] = 1; }
    for (let r = 0; r < HONES.rings; r++) { const add = []; for (let t = 0; t < n / 3; t++) { if (fl[t]) continue; const a = id[I.getX(t * 3)], b = id[I.getX(t * 3 + 1)], c = id[I.getX(t * 3 + 2)]; if (near[a] || near[b] || near[c]) { fl[t] = 1; add.push(a, b, c); } } for (const v of add) near[v] = 1; }
    const to = new Map(), src = [], ix = Array.from(I.array); for (let t = 0; t < n / 3; t++) if (fl[t]) for (const k of [0, 2, 1]) { const v = I.getX(t * 3 + k); let w = to.get(v); if (w === undefined) { to.set(v, w = nv + src.length); src.push(v); } ix.push(w); }
    const all = nv + src.length;
    for (const name of Object.keys(g.attributes)) { const A = g.attributes[name], z = A.itemSize, il = A.isInterleavedBufferAttribute, T = il ? A.data.array.constructor : A.array.constructor, out = new T(all * z), sg = name === 'normal' ? -1 : 1;
      const raw = (i, k) => il ? A.data.array[i * A.data.stride + A.offset + k] : A.array[i * z + k];
      for (let i = 0; i < nv; i++) for (let k = 0; k < z; k++) out[i * z + k] = raw(i, k);
      for (let i = 0; i < src.length; i++) for (let k = 0; k < z; k++) out[(nv + i) * z + k] = raw(src[i], k) * (name === 'tangent' && k === 3 ? 1 : sg);
      g.setAttribute(name, new THREE.BufferAttribute(out, z, A.normalized)); }
    g.setIndex(new THREE.BufferAttribute(all > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); g.userData.hones = 1; HONES.n.push([o.name, n / 3, (ix.length - n) / 3]); }
  m.side = THREE.FrontSide; m.shadowSide = THREE.DoubleSide; m.needsUpdate = true; }
setTimeout(() => { if (window.JAX) window.JAX.HONES = HONES; }, 0);
