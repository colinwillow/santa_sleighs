# Tough Santa -- `santa_tough.glb` (lane B, b102)

Rebuilt by `bash tools/rig_santa.sh` from `v1/models/santa_tough_rig.glb` (his original `santa_tough.glb` and the v1 rig are untouched).
Pose check: `images/feedback/santa_posecheck.jpg` + `santa_skeleton.jpg` (calm / run / rifle aim / chop / sweep, front + side, Gatling on
`weapon_root_right`; skeleton LEFT blue, RIGHT red).

## What is in the file
- **Skin**: his Tripo mesh, 13,957 verts, one 2K colour map (WebP q88), Draco. 2.6 MB with the clips.
- **Skeleton**: 76 bones, Mixamo names (`mixamorig_*`, fingers 1-4), `root` above Hips, hand mounts `weapon_root_right/left` +
  `weapon_tip(_2)` + `gun_tip_right/left`, hat chain `hat_01 > hat_02 > hat_03 > hat_tip` (weighted, under Head).
- **Height**: 1.75 m to the hat top in the file; head joint 1.241 m, hips 0.768 m. Torso half-width 0.43 m (coat + belly; Cyanide's
  shared box is HALF 0.32).
- **26 clips, baked** (blender-addons `pipeline/bake.py`, rest-aligned FK + foot pass; Y Bot library clips from retarget-anims), the same
  list as Cyanide's `tools/rig_jax.sh` / `rig_gillie.sh`:

| clip | Mixamo source | clip | Mixamo source |
|---|---|---|---|
| idle | Rifle Aiming Idle 1 | land | Fall A Land To Standing Idle 01 |
| run_f / fl / fr | Run Forward / Forward Left / Forward Right | chop | Standing Melee Attack Downward |
| run_l / r | Run Left / Right | sweep | Standing Melee Attack Horizontal |
| run_b / bl / br | Run Backward 2 / Backward Left / Backward Right | legs_f / b / l / r | Standard Run / Running Backward / Left Strafe / Right Strafe |
| jump | Rifle Jump | float | Floating |
| fall | Falling Idle | throw | Throw |
| flip | Running Forward Flip | calm | Neutral Idle |
| roll | Running Dive Roll | swap | Grab Rifle From Behind Shoulder |
| up_back / up_belly | Getting Up 2 / 3 | | |

## How the A-pose was handled (v1 lesson 1)
His rig's bone AXES don't run along the bones (the arm axes lie flat while the A-pose arms hang ~17 deg down; the neck is 40 deg off), so a
plain import gave `bake.py` wrong rest directions. `tools/rig_santa_prep.py` imports with every tail on its child joint (the joints and
the mesh don't move), and `bake.py`'s rest alignment then lines his A-pose up with Y Bot's T-pose before the transfer.

## Arm clearance (baked in: armAuto doesn't run on him)
Cyanide's `armAuto` runs only for borrowed-clip heroes; a hero with his own clips reads `own clips` and gets no spread. So
`tools/rig_santa_arms.py` does armAuto's job at bake time: per frame, the smallest outward upper-arm turn that keeps the forearm + hand
skin 4 mm off the rest of his body (3rd percentile, like armAuto; coat skirt included: it is weighted to his thighs), only on frames that
are too close, held + smoothed.

| clip | spread L / R (max deg) | 3rd-percentile clearance before -> after (L / R cm) |
|---|---|---|
| calm | 26 / 38 | -10.7 / -10.1 -> +0.4 / +0.4 |
| legs_f / b / l / r | 32/26, 30/30, 14/18, 24/10 | -9 .. -1 -> about +0.5 (legs_f R -1.1) |
| land, float, sweep, chop | up to 40 | -10 .. -3 -> about +0.5 (chop R -0.6) |

Left as baked: **the rifle-hold clips** (idle, the 8-way run, jump, swap) and throw, flip, roll, the get-ups. In the rifle runs his right
forearm rests on his belly (-1.4 .. -8.7 cm at the elbow end; up to a third of the right forearm + hand skin on the worst frame). Any
turn there pulls the gun hand off the gun and wobbles across the 8-way blend, so Cyanide's rifle hold should take it. **Throw** crosses
his left hand into the belly on the follow-through: a candidate for a fix once he sees it (Cyanide holds the cocked wind-up anyway).
Full table, every clip: `models/characters/santa_clearance.txt` (`tools/rig_santa_check.py`).

## Suggested `CHARS` row (for lane A, `src/07_player.js`)
```js
  { id: 'santa', name: 'SANTA', voice: 'brute', file: './models/characters/santa_tough.glb?v=' + BUILD, headY: 1.24, heft: 1.6 },
```
- `headY: 1.24` keeps him at the cast's 1.75 m to the hat top (the file's own size). v1 had him at 2.0 m: `headY: 1.42` gives that.
- `heft: 1.6`: heavy steps, dust, landing thump (he's built like a fridge).
- No `clipsFrom`, `armOut`, `armAuto` or `leanFix`: his clips are his own (like JAX / GILLIE), so the arm spread is already in them.
- Weapon joints: his own are kept but Cyanide's GUN MOUNT STANDARD re-seats them from the hand + finger joints at load (all Mixamo
  fingers present). The exporter sorted each hand's children alphabetically (Index, Middle, Pinky, Ring, Thumb). That matters only to
  `retargetClips` (borrowed clips), which he doesn't use.
- Cigar: v1 put it on the Head bone, out of the side of the beard (`CIGAR.tough`). Cyanide's `CIG` (05d_hive) is the same kind of
  bone-mounted prop, if lane A wants it back.
