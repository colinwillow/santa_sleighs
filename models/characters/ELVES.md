# The elf girls -- lane D (`elf_red.glb`, `elf_brown.glb`)

Made by `docs/NEW_CHARACTER.md` (Santa's recipe), rebuilt with `bash tools/rig_elf.sh red|brown`. Sources are v1's rigs (his originals and
v1's files untouched): `v1/models/elf_girl_red_rig.glb` / `elf_girl_brown_rig.glb` (his elf + `jiggle_L/R` + v1 hand mounts).

## Choices shared by both
- **Size, in the file**: 1.575 m to the top of the hair (v1: elves 1.8 m to Santa's 2.0; Santa's file is 1.75 m, so 0.9 of him). An
  own-clip hero is NOT resized by the row's `headY` (07_player only scales `clipsFrom` heroes), so the file is the size she plays at.
- **Stand-still clips: lane B's pick for Santa (b111), never `Neutral_Idle`** (his rule): `calm` = Mixamo's action idle stance (frame 0 of
  Action_Idle_To_Standing_Idle: left foot a little forward, right back, facing forward, arms ready) held + a made 3 s breath, `idle2` =
  Warrior_Idle (`tools/rig_santa_idle.py`). (Before b111 landed, ten idles were tried on the red elf; Dwarf_Idle_3 was the best of those --
  kept as a fallback note.)
- **Hand weights smoothed** with lane B's `tools/rig_santa_weights.py` (palm <-> finger steps softened, never across fingers; since b114 it
  also re-blends a band of waist points).
- **Torso weights smoothed** (`tools/rig_elf_torso.py`, after lane B's pass): v1's rigs put the waist almost all on Spine1 (Spine2 owned no
  vertex), so the aim layer's twist landed in one ring. The Hips..Spine2 share of EVERY torso vertex (not only a waist band) is re-dealt by
  height between the bone centres (smoothstep); legs, arms, neck, head, jiggle untouched. Picture `images/feedback/elf_*_twist.jpg`: upper
  body turned 90 deg against the legs (30 per spine bone) + a lean, before / after this pass.
- **Fingers**: thumb + 4, 3 bones each, Mixamo names, each hand's children in Mixamo order (Pinky, Ring, Middle, Index, Thumb, weapon root).
  Every segment carries its own weights. Fist test (`tools/rig_elf_fist.py`, 80 deg per joint, thumb 40) closes without tearing:
  `images/feedback/elf_*_fist.jpg`.
- **Weapon joints written into the file** (`tools/rig_santa_joints.mjs`, lane B's: Cyanide's fist frame / GUNMOUNT): `weapon_root_right >
  weapon_tip_2`, `weapon_root_left > weapon_tip`; v1's old mounts + `gun_tip_*` removed, no clip track on a mount.
- **Jiggle kept**: `jiggle_L` / `jiggle_R` (Spine2 children, v1's falloff weights). No clip drives them; the game can spring them (v1 `makeJiggle`).
- **Clips**: the 59 lane B bakes on Santa (26 Y Bot library + 33 from Cyanide's cybergirl, donors re-rested), same list as `tools/rig_santa.sh`,
  + `rescue_toss` (lane B b171, the balloon rescue: 30 frames at 24 fps, release at frame 24, upper body only; `tools/rig_santa_toss.py` from Throw_In) = 60.
  Arm clearance baked on the free-arm clips (`tools/rig_santa_arms.py`); table in `elf_*_clearance.txt` (ray parity over-reads on open meshes, trust the pictures).
- **Sockets**: every bone `05g_loot.js` measures from is there (Head, Neck, Spine2, shoulders, elbows, wrists, hands, knees, feet). Not yet
  looked at in the game (ATTACH SOCKETS); her big chibi head may want an authored `socket_headTop` -- check when she's wired in.

## RED ELF -- `elf_red.glb` (shipped b116)
- 13,656 verts, one colour map (WebP q88), Draco, 5.3 MB. 72 joints (65 Mixamo incl. fingers + 4 weapon + 2 jiggle + root).
- Bind: head joint 1.239 m, hips 0.84 m, 1.575 m to the hair top (1.52 m in calm).
- Finger weights (verts dominated, segments 1 / 2 / 3): right palm 81, Thumb 33 / 41 / 46, Index 38 / 30 / 30, Middle 29 / 30 / 30, Ring 19 / 30 / 30,
  Pinky 28 / 31 / 34 (left about the same). Torso: dominated by Hips / Spine / Spine1 / Spine2 was 406 / 44 / 421 / **0**, now 347 / 131 / 261 / 276.
- Pictures: `images/feedback/elf_red_posecheck.jpg`, `_skeleton.jpg` (calm / run / rifle aim / chop / sweep, front + side -- the check Gatling
  is Santa-sized, it's only there to show the hand), `_hands.jpg` (Cyanide pistol + rifle on her joint), `_fist.jpg`, `_twist.jpg`.

```js
  { id: 'elf_red', name: 'RED ELF', voice: 'cute', file: './models/characters/elf_red.glb?v=' + BUILD, headY: 1.24 },
```
(`headY` = her bind head joint, informational for an own-clip hero; no `clipsFrom` / `armOut`; no `heft` = a light hero.)

## BROWN ELF -- `elf_brown.glb` (shipped b121)
- 16,275 verts, one colour map (WebP q88), Draco, 4.9 MB. 71 joints (65 Mixamo incl. fingers + 4 weapon + 2 jiggle; no `root`).
- Bind: head joint 1.303 m, hips 0.88 m, 1.575 m to the hair top. Her arms rest 49 deg below horizontal (v1 lesson 1); the bake's rest
  alignment handles it -- the strips show no arm through the body.
- **Fingers re-weighted** (`tools/rig_elf_fingers.py`, her only): v1's ARP weights left knuckle segments nearly empty (Middle 1 / 2 owned
  4 + 3 verts, Pinky2 0-9), so a curl bent only the fingertips -- a claw. Every hand vertex's hand share is re-dealt to its nearest palm or
  finger segment, blended with the parent over the first quarter (no finger shares with another), then lane B's smoothing. The fist now
  closes (`elf_brown_fist.jpg`). Dominated-vertex counts after the smoothing (right): palm 86, Thumb 22 / 22 / 41, Index 46 / 25 / 21,
  Middle 31 / 11 / 27, Ring 2 / 17 / 26, Pinky 44 / 0 / 26 -- Ring1 + Pinky2 still carry weight but no longer DOMINATE any vertex (the
  smoothing spreads them); the left hand is the same story (Middle2 0, Ring1 0). Watch her pinky / ring on the gun in the game.
- Torso: dominated by Hips / Spine / Spine1 / Spine2 was 262 / 453 / 154 / 69 (after lane B's pass), now 633 / 310 / 131 / 130.
- Pictures: `images/feedback/elf_brown_posecheck.jpg`, `_skeleton.jpg`, `_hands.jpg`, `_fist.jpg`, `_twist.jpg`.

```js
  { id: 'elf_brown', name: 'BROWN ELF', voice: 'cute', file: './models/characters/elf_brown.glb?v=' + BUILD, headY: 1.30 },
```

## Gun poses + the rifle SUPPORT HAND (lane B's b218 recipe) -- ON since b224
- Rows: `poses: './models/characters/elf_red_poses.glb?v=' + BUILD` (and brown). The files = CYANIDE's hand-posed stances (jax `cybergirl_poses.glb`:
  pose_rifle / pose_pistol / pose_rpg) baked on each elf, cut to skeleton + clips (`tools/rig_santa_poses.mjs`). `tools/rig_elf.sh` rebuilds them.
- **Chest upright** (`tools/rig_elf_upright.py`; lane B found the cause): the game's spineStab (09_combat STAB, w .85) turns Spine / Spine1 / Spine2 while a
  gun is up so the chest line Spine2 -> Neck points up. CYANIDE's pose reads +0.1 deg there, but baked on the elves' chibi spines the chest leaned BACK
  (red rifle -25.9, pistol -34.8; brown -52.5 / -70.1 deg), so the stab threw them forward and the rifle hung at the hip pointing down (b223 audit).
  Now every pose has Spine / Spine1 / Spine2 pitched forward (split .3 / .35 / .35, the stab's own) to 0.0 deg, the shoulders and the neck kept at their
  world rotation, so the arms, gun and head keep their pose (`images/feedback/elf_poses_upright.jpg`: the four stances after).
- **Support hand** (`tools/rig_elf_support.py` = lane B's `rig_santa_support.py` with `--diag none` + `--rgame`): pose_rifle's left arm re-solved from
  each elf's in-game measure on the upright poses (lane B's `tools/rig_santa_relmeasure.mjs`). **In game: red 0.0 cm / 0.1 deg, brown 0.0 cm / 0.2 deg
  off CYANIDE's grip** (Santa 0.2 / 0.2).
- Audit (`tools/rig_santa_audit.mjs`, before = the raw clips, after = the poses): `images/feedback/elf_hold_audit_{rifle,pistol,gatling,melee_jug}.jpg`.
  Rifle: up at idle like CYANIDE's, both hands on it, level running and firing. Pistol: aimed forward, no more pointing down on the run.
