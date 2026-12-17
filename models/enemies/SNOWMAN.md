# The snowman monster -- lane D (`models/enemies/snowman.glb`)

An ENEMY first, built as a full hero so he can be playable later (v1's design wants that). Made by `docs/NEW_CHARACTER.md`, rebuilt with
`bash tools/rig_snowman.sh` (= `tools/rig_elf.sh snowman`). Source: v1's `v1/models/enemies/snowman_monster_rig.glb` (ARP on his Tripo
`snowman_monster.glb`; his original and v1's file untouched).

## What is in the file
- **Size, in the file: 2.275 m** (v1 played him at ~2.6 m beside a 2.0 m Santa; Santa's file is 1.75 m, so the same ratio). Head joint 1.62 m,
  hips 0.74 m; 2.07 m tall in calm (the stance crouches him).
- 12,130 verts, one colour map (WebP q88), Draco, 5.8 MB. 59 joints (Mixamo names, 3 bones per finger + thumb, hands in Mixamo order, weapon joints).
- **Fingers RE-RIGGED from his mesh** (`tools/rig_snowman_fingers.py`): v1's ARP finger joints didn't follow his glove (the Middle chain went
  up 7 cm then down 14; Index3's vertices sat 15 cm from its bone), so a curl -- every punch clip's fist, the game's finger grip -- stretched a
  long bar out of each hand. Now each hand is cut across the palm until the four fingers part into separate blobs (the thumb the same way on
  its own axis), a new 3-joint chain runs through each blob's centroids, and its vertices are weighted along it. Then lane B's hand smoothing.
  Fist test closes clean: `images/feedback/snowman_fist.jpg`. Right hand, vertices dominated (segments 1 / 2 / 3): palm 231, Thumb 131 / 97 / 121,
  Index 93 / 56 / 78, Middle 87 / 67 / 68, Ring 99 / 41 / 78, Pinky 75 / 47 / 80 (left the same).
- **Waist**: lane B's waist pass (in `rig_santa_weights.py`) only. The elves' extra torso pass (`rig_elf_torso.py`) was tried on him and
  sheared the floating coal buttons on his belly in the twist test, so it is off for him.
- **Weapon joints** written into the file (lane B's `rig_santa_joints.mjs`, Cyanide's fist frame). No gun close-up for him: at his size the
  slab round the fist is all head and hat. The fist frame is the same rule as Santa's and the elves'.
- **Sockets**: the bones `05g_loot.js` measures from are all there. Not yet looked at in the game.

## Clips (72)
- **The hero set, 59**: exactly what lane B bakes on Santa (`tools/rig_santa.sh`): 26 Y Bot library + 33 from Cyanide's cybergirl,
  `calm` = the action-idle stance held + a breath, `idle2` = Warrior_Idle (never Neutral_Idle).
- **The enemy set, 13, as `e_*`**: v1's snowman roles (v1 `src/anim.js`), Mutant clips like Cyanide's robot (`ROBOANIM`):
  `e_idle` Mutant_Breathing_Idle, `e_walk` Mutant_Walking, `e_run` Mutant_Run, `e_swipe` Mutant_Swiping, `e_punch` Mutant_Punch,
  `e_jump` Mutant_Jump_Attack, `e_roar` Mutant_Roaring, `e_flex` Mutant_Flexing_Muscles_1, `e_hit` Hit_Reaction, `e_die` Mutant_Dying,
  `e_scoop` Pick_Up_Item + `e_throw` Throw (v1's snowball: scoop snow from the ground, overhand heave), `e_getup` Getting_Up.
  Root motion stays in the clips (Hips position) -- strip it in code where the game moves him, as `04_enemies.js` does for the robot.
- Pictures: `images/feedback/snowman_posecheck.jpg` / `_skeleton.jpg` (hero clips; the check Gatling is Santa-sized), `_enemy_clips.jpg`
  (all 13 e_* clips, mid-clip, front + 3/4), `_fist.jpg`.

## Row (lane A wires it: as an enemy, or as a `CHARS` hero later)
```js
  { id: 'snowman', name: 'SNOWMAN', voice: 'brute', file: './models/enemies/snowman.glb?v=' + BUILD, headY: 1.62, heft: 1.6 },
```
(`headY` = his bind head joint, informational for an own-clip hero; `heft` = heavy steps like Santa.)
