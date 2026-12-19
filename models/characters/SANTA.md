# Santa -- the game's Santa is NO-COAT Santa (`santa_nocoat.glb`, lane B, b107; idle b111)

Colin's playtest of b106 (Tough Santa): *"It's the wrong Santa. We were supposed to use the Santa WITHOUT his coat; the coat one rigs weird.
His hand is super messed up when he holds the weapon."* So no-coat Santa replaces him. Tough Santa's file stays (bottom of this note).
Every step below is the general recipe in `docs/NEW_CHARACTER.md`; `bash tools/rig_santa.sh` rebuilds him (`tough` as the argument
rebuilds Tough Santa the same way).

Pictures: `images/feedback/santa_nocoat_posecheck.jpg` + `santa_nocoat_skeleton.jpg` (calm / run / rifle aim / chop / sweep, front + side,
skeleton LEFT blue / RIGHT red), `santa_nocoat_hands.jpg` (Cyanide's pistol + rifle on his weapon joint, four views).

## What is in the file
- **Source**: v1's `santa_no_coat_rig.glb` (Auto-Rig Pro on his `santa_no_coat.glb`, fingers on the AI rerun at samples 6 / thresh .35, v1
  `arp2mix.py` Mixamo names, hat chain). His original and the v1 rig are untouched.
- **Skin**: 13,607 verts, one colour map (WebP q88), Draco. **5.1 MB** (59 clips; Tough Santa with 26 was 2.6).
- **Size**: 1.75 m to the hat top in the file; head joint 1.324 m, hips 0.747 m.
- **Skeleton**: 63 joints. Mixamo names, 3 bones per finger + thumb, each hand's children in **Mixamo order** (Pinky, Ring, Middle, Index,
  Thumb, then the weapon root). Hat chain `hat_01 > hat_02 > hat_03 > hat_tip` under Head.
- **Hands**: every finger segment carries its own weights (right hand: palm 225 verts, Index 17 / 56 / 32, Middle 29 / 19 / 46, Ring 12 / 22 / 35,
  Pinky 15 / 6 / 52, Thumb 77 / 23 / 59). An 80 deg curl on every joint closes a fist without tearing (it is a chunky glove: the fist reads
  mitten-like). His bones run along the fingers, which is what the game's FINGER GRIP needs (it works from joint positions and the palm normal).
- **Weapon joints, written into the file** (`tools/rig_santa_joints.mjs`): `weapon_root_right > weapon_tip_2`, `weapon_root_left > weapon_tip`,
  children of the hands, weighted to nothing, joints of the skin, placed by Cyanide's fist frame (`fistFrames` / `GUNMOUNT`, docs/WEAPON_JOINTS.md).
  v1's old joints + `gun_tip_*` are gone, and no clip carries a track on a mount (1,062 dropped).

## Hands, b112 (fix 2 of his b108 playtest: "a real grip, fingers wrapped, no warping")
- Measured first: the segmentation was already right (0 of 733 hand vertices on a different finger than the one they sit on), but the steps
  palm -> finger segment were hard, so a closing hand creased and faceted. `tools/rig_santa_weights.py` smooths the hand + finger weights
  (6 rounds, k .5) along each finger and into the palm only, never across to the next finger, keeping each vertex's total hand weight (the
  wrist blend does not move) and treating UV-seam duplicates as one point (no cracks).
- Proof `images/feedback/santa_nocoat_grip.jpg`: Cyanide's pistol + rifle on the joint, fingers starting straight and closing until they touch
  (`tools/rig_santa_grip.py`, an approximation of the game's FINGER GRIP). Pistol: before, ring + pinky stop at 36 / 39 deg, after,
  middle + pinky wrap all the way (105 deg) and the fist reads round and smooth. Rifle: its thick grip already crosses his straight fingers,
  so this solver cannot close them (the gun meshes are not closed, inside tests misread); the game's own grip has to show the rifle.

## Waist, b114 (fix 3 of his b108 playtest: "when he shoots while running the torso and waist pinch and twist")
- Cause: the game plays the legs from one clip (the run) and the upper body from another (the aim). So the whole turn between them lands at
  the Spine joint, and his old weights went from Hips to Spine over a thin band: the belt sheared and the waist pinched.
- `tools/rig_santa_weights.py` (WAIST): every torso point's Hips / Spine / Spine1 / Spine2 weights re-blended by HEIGHT (a smooth kernel over
  the four joints, sigma 1.6 x their spacing = 19.5 cm), then 8 smoothing rounds; each point keeps its torso total, so leg and arm weights
  do not change.
- Proof `images/feedback/santa_nocoat_waist.jpg` (`tools/rig_santa_twist.py`: run_f legs, upper body 90 deg off, plain grey + cavity): before /
  after / after + the turn shared over three joints. The weights soften it, but a 90 deg turn carried by ONE joint still pinches in linear-blend
  skinning, whatever the weights (the narrowest slice keeps 90 % of its width either way).
  **The decisive fix is lane A's**: the upper-body layer should hand the aim turn a third each to Spine / Spine1 / Spine2. With that, the
  same weights keep 96 % and the belt stops shearing (third row).

## Dynamic hat (b118)
- The chain v1 made is in the file and weighted with a clean falloff: `hat_01` (under Head, mean weight .06) > `hat_02` (.26) > `hat_03` (.66) >
  `hat_tip` (the pompom, .79); nothing else rides them, the brim stays on the Head.
- Driven by Cyanide's hair sim: the row carries `hairChains: ['hat_01']`, which sets up capsules round his head (r .27 m, the hat included),
  shoulders and upper arms. One line in `src/07_player.js loadChar1` lets a hero with his OWN clips build chains too (it only ran for borrowed-clip
  heroes). In game (headless): 1 chain, 4 bones, 0 cm inside any capsule through a run; it swings to the sim's 70 deg limit.
- Frames: `images/feedback/santa_nocoat_hat.jpg` (stand, run, stop, turn, jump, land; headless runs ~3 fps, so it reads jerkier than the phone).
- Feel = the shared `HAIR` numbers (k 3.2, damp 2.6, gravity .55, 70 deg). Hair chains have no per-hero tune yet; if he wants it heavier or
  calmer, that's a `hairTune` on the row for lane A (perf LOOK HAIR STIFF already scales it live).

## Milk jug grenade prop (b119): `models/props/milk_jug.glb`
- Cut from his own belt bottle by `tools/rig_santa_jug.py` (his body file is not changed): 246 verts, 172 faces, 1 mesh / 1 material = 1 draw,
  its own 256 px texture baked from his atlas onto a compact UV layout, 20 KB. Standing up (+Y), 0.28 m tall at his 1.75 m file size (the game
  scales the prop, not his model).
- **Origin = `grip` = the neck** (held like a Molotov); `grip_tip` 6 cm down the bottle's axis. That's the handle line of docs/WEAPON_JOINTS.md, so it
  goes on `weapon_root_right` like a gun (09 gunJoints reads `grip` / `grip_tip`). Picture: `images/feedback/santa_milk_jug.jpg`. The back carries the dark
  patch Tripo painted where it sat against his hip.
- **His belt bottles** (for lane A, to hide one while it is thrown): three cow-face bottles on his RIGHT hip, each a loose part of the body mesh
  weighted to RightUpLeg. Rest-pose boxes in his file (glTF metres, model space, 1.75 m tall, before `headY`):
  - bottle 0 (the prop): 246 verts, min (-0.330, 0.613, 0.242) max (-0.180, 0.902, 0.391)
  - bottle 1: 245 verts, min (-0.439, 0.623, -0.062) max (-0.269, 0.916, 0.305)
  - bottle 2: 203 verts, min (-0.432, 0.652, 0.039) max (-0.302, 0.903, 0.153)
  There are no vertex groups in glTF, and Draco reorders vertices, so find a bottle at load as the connected part whose bind-pose vertices fall in
  its box (then collapse its skin weights, or scale those vertices to 0, while it is in the air).

## Gatling hold clips (b142): `gat_idle`, `gat_fire`
A one-hand hip carry, authored offline by `tools/rig_santa_gat.py` on the 1.08 m Gatling. Notes, numbers and how to play them are in
`models/guns/GATLING.md`; pictures `images/feedback/gatling_hold.jpg`.

## rescue_toss (b171): the balloon rescue
- **`rescue_toss`**: 30 frames at 24 fps = **1.21 s**, UPPER BODY ONLY (Spine and up: spine, neck, head, shoulders, arms, hands, fingers; no Hips /
  leg tracks, so the legs keep their own clip). Made by `tools/rig_santa_toss.py` from Mixamo **Throw In** (Y Bot library), in `tools/rig_santa.sh`.
- Timing: 0-0.30 s hands at the belt (clipping the carabiner on), 0.30-1.00 s the scoop and the lift, **the kid leaves his hands at frame 24 =
  1.00 s** (hands in front of his face, still rising: 1.48 m on Santa), then 0.2 s of follow-through up to 1.58 m.
- Also on the **red + brown elves** (lane D's files; only the clip was added, nothing else in them changed): baked on their skeleton by lane D's
  own recipe (prep + weights steps of `tools/rig_elf.sh`, then the same toss step), merged in by `tools/rig_santa_addclip.mjs`. Their rest poses
  match the bake to 0.04 deg. Release the same frame 24 = 1.00 s (red's hands 1.27 m, brown's 1.03 m: her face height).
- Picture: `images/feedback/santa_rescue_toss.jpg`.

## Checked in the game (headless, a scratch copy with his row pointed at this file; nothing pushed outside lane B)
- **His joints = the game's own**: the file's `weapon_root_*` vs the game's STANDARD re-seat (`rec.wOld` vs `rec.wStd`): **0 mm, 0.03 deg**, both hands.
- **`JAX.gunMountStat()`**, STANDARD: pistol held **off 0 / tilt 0 / roll 0**, rifle **0 / 0 / 0**. Every couple of seconds the pistol swings
  out (up to 71 deg, roll 180) and back: that is the game's pistol flourish (`FLOUR`). CYANIDE shows the identical series at the same moments.
- **Finger grip** (`GRIP.stat`, rifle): thumb, index, middle and ring land on the gun, the pinky just short of it.
- **Sockets** (docs/ATTACH_POINTS.md): all 18 resolve on his bones (headTop / face on Head, neck, chest / back on Spine2, shoulders, elbows,
  wrists, hands, knees, soles).
- **Head**: 1.235 m above his feet in game (row `headY: 1.24`), model scale 1.

## Clips (59, baked with blender-addons `pipeline/bake.py`, rest-aligned FK + foot pass)
- **26 from the Y Bot library** (retarget-anims), the list Cyanide's `tools/rig_jax.sh` bakes: idle (Rifle Aiming Idle 1), run_f / fl / fr / l / r /
  b / bl / br, jump, fall, flip, roll, land, chop, sweep, legs_f / b / l / r, float, throw, calm (Neutral Idle), swap, up_back, up_belly.
- **33 from Cyanide's `cybergirl.glb`**: every other clip the game asks for, so nothing reads "missing clip". The melee set (katana_spin,
  katana_slash_1, katana_combo3, katana_360h, katana_slash_3, katana_down, katana_jump_attack, katana_idle, melee_01 / 02 / 03 / 05,
  flying_kick, hurricane_kick, slide_kick), walk, jog, float_back, float_belly, slide, hitback, hithead1 / 2, fallroll, idle2, the pistol
  pack (p_idle, p_run, p_runb, p_strl, p_strr), tuck, flip_open, slam.
- **Donors re-rested first** (`tools/rig_santa_donor.py`): `bake.py` aligns rests by bone TAIL directions. Her file's tails run 5-10 deg
  off her limbs, and her hips 23 deg off the spine (the Y Bot clips 7 deg at the hips). That would have been a lean in every clip. Each
  donor's tails now sit on their child joints, every frame re-keyed so the motion is unchanged (worst joint drift 0.00-1.4 mm).

## Stand-still clips (b111): NEVER Neutral_Idle
His b108 playtest: Mixamo's Neutral_Idle (the old `calm`) puts the weight on one leg, shoves the hip out and slouches; terrible on a round
body. `tools/rig_santa_idle.py`:
- **`calm`** (the plain stand: pistol down, grenade, the title) = Mixamo's **action idle** stance (the first frame of
  Action_Idle_To_Standing_Idle: left foot a little forward, right foot back, facing forward, arms asymmetric and ready), held, plus a 3 s breath
  made on the chest, neck and arms. The feet never move.
- **`idle2`** (the game's second idle, after standing still with a grenade) = **Warrior_Idle** (square, symmetric; hip .04 in the library's
  idle ratings, Neutral .62). Its upper body flings the arms out once mid-loop, which is fine for a fidget but is why `calm` doesn't borrow it.
- The rifle stance `idle` stays Rifle Aiming Idle (upper body only in game).
- Choices for Colin: `images/feedback/santa_nocoat_idles.jpg`: A action idle (the default now), B Warrior, C Ready (fists up), D Dwarf Idle 2,
  E Fighting, F Great Sword, x Neutral (gone). Any of them can become `calm` by its library name in `tools/rig_santa.sh` (`calm_pose:`).

## Arm clearance (baked in: the game's armAuto skips heroes with their own clips)
`tools/rig_santa_arms.py` turns the upper arm out (up to 30 deg) only on frames where the forearm + hand would cut his body, only on the
free-arm clips (calm, idle2, walk, jog, legs_*, land, float*, fall, chop, sweep). Before it, his hands sank into the milk bottles and pouches
on his belt in calm and walk; after it, they hang clear (pictures checked).
**The numbers in `santa_nocoat_clearance.txt` overstate "inside" on this mesh.** The test is ray parity, and his Tripo mesh is open where the
arms join, so many readings are false (the paint-the-inside-red check showed almost nothing inside where the table says 50-70 %). Trust
the pictures; a better inside test is the next refinement.

## Known, for his next look
- **Rifle aim**: on his short arms, Y Bot's rifle idle brings the rifle up through his cheek and beard (hand strip, bottom row). The mount is
  exact. It is the clip + the hold, a candidate for a Santa-own rifle pose (v1 lesson 4: a pose sandbox).
- Melee clips come from a slim heroine: the swings pass close to his belly. Left as baked.

## `CHARS` row (lane A switches `src/07_player.js`)
```js
  { id: 'santa', name: 'SANTA', voice: 'brute', file: './models/characters/santa_nocoat.glb?v=' + BUILD, headY: 1.24, heft: 1.6 },
```
- `headY: 1.24` keeps him at the cast's 1.75 m (to the hat top); `headY: 1.42` makes him v1's 2.0 m.
- `heft: 1.6`: heavy steps. No `clipsFrom` / `armOut` / `leanFix`: his clips are his own, the arm spread is in them.

---

## Tough Santa (b102, replaced): `santa_tough.glb`
Kept in the repo; `bash tools/rig_santa.sh tough` rebuilds it with the same pipeline (the old file is the b102 build: 26 clips, his own v1
weapon joints). Pictures `images/feedback/santa_posecheck.jpg` / `santa_skeleton.jpg`, clearance `santa_tough_clearance.txt`. His rig's bone
axes do not run along the bones (arms 17 deg, neck 40 deg off), and his fingers are the reason his hand broke on the gun.

## b207 weapon hold fix (Colin's rifle-up screenshots, b19x)
- Audit: `node tools/rig_santa_audit.mjs <repo copy> <out> <tag> santa` (and `AUD_PFX=jax ... <jax clone> ... cyanb` for CYANIDE in the same engine), joined by
  `tools/rig_santa_audit_strip.py` into `images/feedback/santa_hold_audit_{pistol,rifle,gatling,melee_jug}.jpg` (columns: before / after / CYANIDE).
- ROOT CAUSE: the GUN MOUNT STANDARD (07 fistFrames) reads the fist's diagonal off the bind knuckles; on Santa it measured 1.9 deg (CYANIDE 27.9): his
  knuckle line is square to his hand, so the barrel ran straight along wrist -> knuckle, and every Mixamo-authored clip (made for a 28 deg fist) tipped the
  rifle ~26 deg up. Second: he had no `poses` (CYANIDE's hand-posed gun stances own the hold while a gun is up), so the raw clips held it.
- FIX: the row's `fistDiag: 27.9` (fistFrames sets the diagonal instead of reading it; the offline tools use FIST_DIAG = the same) + `santa_poses.glb`
  (cybergirl_poses.glb baked on his rig, tools/rig_santa.sh); the Gatling's gat_idle / gat_fire re-baked on the new frame.
- Still open: the rifle's support (left) hand sits near, not on, the fore-stock (as the clips leave it; no IK added).

## b218 rifle support hand
- CYANIDE has no support-hand IK for a rifle: her left hand is on the fore-stock because her pose_rifle was posed with her gun. Baked onto Santa it hung
  ~32 cm off. `tools/rig_santa_support.py` re-solves pose_rifle's left arm offline (two-bone, the elbow plane kept) so his LEFT weapon joint lands where
  CYANIDE's sits relative to her right joint in game (measured, settled stand: (-0.188, 0.101, 0.012) m), corrected for the game's own right-hand layers
  (D_FIX: LONG GUN LEVEL roll / aim / additive idle, 12.5 deg, 1.3 cm). In game after: 0.2 cm / 0.1 deg off hers. Reach 37 of his 44 cm arm.
- Audit note: hold the rifle ~7 s before the idle shot (the swap + raise take ~2-3 s headless); the rifle close-ups (idleL / fireL) are from his front-left.
- Elves (lane D): fist diagonals fine (29.5 / 28.1 deg); they have no `poses`, so they hold guns with the raw clips. Same fix possible for them:
  bake cybergirl_poses on their rig (tools/rig_santa.sh poses step) + the support pass.
