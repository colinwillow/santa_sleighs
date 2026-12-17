# NEW CHARACTER -- rig, fingers, weapon joints, sockets, bake, checks

Every character (Santa, the elves, the snowman) goes through these steps. Santa's run is the working example: `tools/rig_santa.sh` +
`models/characters/SANTA.md`. Cyanide's own checklist (its `docs/NEW_HERO.md`) is the reference for the game side; `docs/WEAPON_JOINTS.md` and
`docs/ATTACH_POINTS.md` are the standards used here.

Tools needed once per container: `bash ../blender-addons/pipeline/setup.sh` (pip bpy in `/home/user/arp/bl`, gltf-transform in `/home/user/arp/gt`;
the Auto-Rig Pro + AI parts only if the character needs rigging). Repos beside this one: `blender-addons`, `retarget-anims`, `jax`.
Pip bpy reads neither Draco nor WebP: `gltf-transform copy` + `gltf-transform png` first. His original model files are never edited.

## 1. Rig
- Mixamo bone names (`mixamorig_*`): Hips > Spine > Spine1 > Spine2 > Neck > Head (+ HeadTop_End), Shoulder > Arm > ForeArm > Hand, UpLeg > Leg >
  Foot > ToeBase. A fresh model: `blender-addons/pipeline/run_rig.sh` (Auto-Rig Pro, Smart + AI) then `arp2mix.py`. A v1 rig: reuse it.
- **Bone axes along the bones.** Import with every tail on its child joint (`tools/rig_santa_prep.py`: Blender's FORTUNE heuristic). Check it:
  the angle from each bone's tail to its child should read 0 (Tough Santa's arms read 17 deg, his neck 40). The mesh and joints don't move.
- Scale to 1.75 m to the top of the head / hat (the cast), feet on 0. The game sizes him with the row's `headY`.
- Extra chains (hat, hair, jiggle) stay as they are: name them, weight them, list them in the character's note.

## 2. Fingers
- Thumb + 4 fingers per hand, 3 bones each, Mixamo names (`*HandIndex1..3` ...). Each hand's children in **Mixamo order: Pinky, Ring, Middle,
  Index, Thumb**, then the weapon root. Blender's exporter sorts them alphabetically, so the joint step (4) re-orders them in the GLB.
- Every segment must carry its own weights: count the vertices dominated by each finger bone (none at 0).
- Smooth the hand weights (`tools/rig_santa_weights.py`): along each finger and into the palm, never across fingers, total hand weight kept,
  seam duplicates as one point. Hard palm/segment steps crease a closed fist even when every vertex sits on the right finger.
- Grip test: `tools/rig_santa_grip.py` (the pistol + rifle on the joint, fingers closing until they touch). The pistol must read as a round fist.
- Fist test: curl every finger joint 80 deg toward the palm (thumb about half) and render the hand. No tearing, no finger poking through.
  Auto-Rig Pro's finger AI fails now and then (thumbs): rerun with `arp_smart_AI_samples` 6 / `arp_smart_AI_thresh` .35.

## 3. Bake the clips
- `blender-addons/pipeline/bake.py rig.glb out.glb --donor <glb> clip ...` (rest-aligned FK + foot pass).
- The clip set: the 26 Y Bot library clips Cyanide's `tools/rig_jax.sh` lists (`retarget-anims/library/clips`, `jax/tools/skinify.mjs` adds the
  stub skin Blender needs), plus every other clip the game asks for (`CLIPS` in `src/07_player.js`: the melee set, walk / jog, hits, pistol
  pack, tuck / flip_open / slam) from Cyanide's `models/characters/cybergirl.glb`. The game warns `missing clip` for any it can't find.
- **Idles: NEVER Mixamo's `Neutral_Idle`** (Colin hates it: weight on one leg, hip out, slouched, hands through a round body). Cyanide and v1
  baked `calm` from it, so don't copy that line. Santa's `calm` = the action idle stance (frame 0 of Action_Idle_To_Standing_Idle) held + a made
  breath (`tools/rig_santa_idle.py`); `idle2` = Warrior_Idle. Check `retarget-anims/library/ratings/idles.json` (`hip` = hip pushed out, in hip
  widths; under ~.15 reads square), but LOOK at it on the body too: Warrior_Idle rates square yet flings its arms out mid-loop, and the Dwarf
  idles rate .84 because they shift onto one leg. Render 4-6 candidates front + side on the character before picking.
- **Re-rest every donor first** (`tools/rig_santa_donor.py`): `bake.py` lines rests up by tail directions, so a donor whose tails miss its
  joints (the hips by 7-23 deg) tilts every clip. The script moves the tails onto the joints and re-keys each frame; the motion is unchanged.
- **Arm clearance**: the game's `armAuto` skips heroes with their own clips, so bake it (`tools/rig_santa_arms.py`): the smallest outward
  turn of the upper arm per frame, only on free-arm clips (never the gun holds, melee, flips, get-ups). Check it in renders; on open Tripo
  meshes the inside test over-reads.

- **Waist weights** (`tools/rig_santa_weights.py` WAIST): upper body and legs play different clips, so the aim turn lands at the Spine. Blend
  Hips / Spine / Spine1 / Spine2 by height over a wide band (sigma ~1.6 x the joint spacing) and smooth it. Check with `tools/rig_santa_twist.py`
  (run legs, upper body 90 deg off): no shear band, no candy wrapper. One joint carrying 90 deg always pinches a little: the game should share
  the turn over the three spine joints.

- **Swinging parts** (hats, hair, ears): a bone chain under the Head weighted with a falloff (root light, tip full), then `hairChains: ['<root>']`
  on the row (head / neck / shoulder / arm colliders). Since b118, heroes with their own baked clips get chains too.

## 4. Weapon joints (write them into the GLB)
`tools/rig_santa_joints.mjs in.glb out.glb` (run with `/home/user/arp/gt/node_modules` beside it). From the BIND pose of each hand, as the
game's `fistFrames` does (`GUNMOUNT = { along .5, out .5, heel .3, tip .08 }`):
- `x` = wrist -> HandMiddle1 (length L); palm normal `n` = x cross (Pinky1 - Index1), negated on the left, made square to x;
- grip axis `A` = Index1 -> (Pinky1 moved .3 L back toward the wrist), flattened into the palm plane; barrel `F` = x made square to A;
- **root** = wrist + .5 L along x + .5 L along n; **tip** = root + .08 m along A; joint frame **-Y = A, -X = F**, Z = X x Y, world scale 1.
- Names: `weapon_root_right > weapon_tip_2` under RightHand, `weapon_root_left > weapon_tip` under LeftHand; joints of the skin, weighted
  to nothing, no clip tracks on them (the script drops any, and removes old `weapon_*` / `gun_tip_*` bones).
- Then WebP + Draco: `gltf-transform webp in out --quality 88 && gltf-transform draco in out`.

## 5. Sockets
Nothing to author: `src/05g_loot.js` measures the 18 sockets (headTop, face, neck, chest, back, shoulders, elbows, wrists, hands, knees, soles)
from the skin at first use. Check they all resolve on his bones (`rec.attach`), or turn on perf **ATTACH SOCKETS** and look. A socket that sits
wrong gets an authored `socket_<name>` bone.

## 6. Checks (headless, before you show Colin)
- **Pose strip**: `tools/rig_santa_check.py` + `tools/rig_santa_strip.py` -> `images/feedback/<who>_posecheck.jpg` / `_skeleton.jpg` (calm / run /
  rifle aim / chop / sweep, front + side, the gun on the hand). No T-pose frame, no arm through the body, hands where a gun is held.
- **In the game**: a scratch copy of the repo (`cp -al`, then point the row at the new file), Playwright with swiftshader. Read
  `JAX.gunMountStat()` with the pistol and with the rifle held: off / tilt / roll **0 / 0 / 0** in STANDARD (the pistol's flourish swings it
  out for a moment every few seconds on every hero; read between). Compare the file's joints to the game's re-seat: `rec.wOld` vs
  `rec.wStd` should match (Santa: 0 mm, 0.03 deg). `JAX.GRIP.stat` shows which fingers reach the gun.
- **Hand close-ups**: `tools/rig_santa_hands.py` puts Cyanide's real pistol + rifle on the joint by the same rule (`gunMountM`: handle line on
  -Y, barrel down -X) and renders four views round the fist -> `images/feedback/<who>_hands.jpg`.
- Row: `{ id, name, voice, file: './models/characters/<file>.glb?v=' + BUILD, headY, heft }` (`headY` = the head joint height you want; no
  `clipsFrom` / `armOut` when the clips are baked on him). Lane A pastes it.
- Push first, then show Colin the strips. He verifies on his phone.
