# GATLING -- `models/guns/gatling.glb` (lane B)

Santa's signature gun (DESIGN.md): v1's snowflake minigun, the `gatling` in `v1/models/weapons/guns_rigged.glb` (his `guns_01.glb` is
never edited), rebuilt in Cyanide's gun format by `bash tools/rig_gatling.sh` (`tools/rig_gatling.py`, check `tools/rig_gatling_check.py`).
Pictures: `images/feedback/gatling_model.jpg` (the points), `gatling_on_santa.jpg` (on his joint in his clips), `gatling_hipfire.jpg` (the suggested hold).

## The file
- **Size**: **1.08 m** muzzle to back end (b130 shipped 1.35; shortened for his arms in the hold clips. Cyanide's rifle is .96, the rpg 1.0).
  One number in `tools/rig_gatling.sh`; the hold clips are authored for this size, so change both together.
- **Axes** (glTF, metres): barrel down **-X**, top **+Y**, like his other guns (docs/WEAPON_JOINTS.md 4). Origin = the right-hand grip.
- **Draws**: 2 meshes, 1 material: `gatling` (the body, 3,791 verts) and its child **`barrels`** (309 verts), one 1024 px WebP, Draco, 243 KB.
- **`barrels`**: its origin sits ON the spin axis (the cluster's centre within 5 mm), so it spins in place about its **local X** (the barrel
  line): `barrels.rotation.x += w * dt`. v1 spun it up to 30 rad/s while firing (`spin += ((firing ? 30 : 0) - spin) * (1 - exp(-(firing ? 5 : 1.5) dt))`).
- **Points** (empties, children of `gatling`; glTF metres from the origin):

| node | where | glTF position |
|---|---|---|
| `grip` | RIGHT (trigger) hand: the middle of the rear post of the top handle (a spade grip) | (0, 0, 0) |
| `grip_tip` | 6 cm down that post (toward the back / bottom): the handle line | 6 cm along d below |
| `grip_l` | SUPPORT hand: the front post of the top handle (a fore-grip; unused by Santa's hold) | (-.246, .093, .016) |
| `grip_l_tip` | 6 cm along it, toward the back | |
| `muzzle` | the barrel tips, on the spin axis | (-.968, -.177, -.038) |
| `eject` | casings: under the body, by the ammo belt | (-.46, -.29, -.015) |

Box (1.08 m): x -.97 .. .11, y -.54 .. .14 (the belt hangs low), z ±.25. (Positions scale with the length from the grip.)

## For the weapon code (lane A)
- `gunJoints(name, scene)` already reads `grip` / `grip_tip` from a file. It returns early without a `GUNPTS` entry, so add
  `GUNPTS.gatling = { h0: [0, 0, 0], d: [.6, -.79, -.12], bar: [-1, 0, 0] }` (d = the grip -> grip_tip direction; the file's own nodes win).
  The barrel is -X, so no `LONGFIX` turn is needed.
- The support grip is new to Cyanide's long guns (they lean on the clip's left arm); `RPG.gripL` + `rpgRestIK`'s left-arm IK is the
  pattern to copy onto `grip_l`.

## The hold on Santa: CLIPS, not code IK (b142)
Colin on b136's code-forced two-hand IK: "his arms cut through his body so he's forcibly holding it". So the hold is authored offline
(`tools/rig_santa_gat.py`) and baked into `models/characters/santa_nocoat.glb`:
- **`gat_idle`** (91 frames, loops: his calm breath) and **`gat_fire`** (13 frames, loops: a kick every 2 frames = 15 shots/s, the gun 1.2 cm
  back + .4 cm up, the chest rocking .6 deg). Full-body keys: the legs are his calm (action idle) stance.
- **The hold: a one-hand HIP CARRY.** The gun level at his right hip, outside his belly (grip 48 cm to his right of the hips joint, 25 cm
  forward, 20 cm up, the barrel along his forward), his right fist on the rear post of the top handle, the forearm along the gun. His LEFT arm
  hangs free as his calm idle has it (fist closed).
- **Checked, every 15th frame of gat_idle, the gun on his joint exactly as the game mounts it**: gun never enters his body more than
  3.1 cm (its back end touching his hip at the start of the breath); right forearm clear by 4.7 cm or more; left forearm within 2.9 cm of
  his belt pouch (touching, not through). Pictures `images/feedback/gatling_hold.jpg`.
- **Two-hand holds were searched first and fail on his proportions**: with the gun in front of the belly, the left hand fell 13-31 cm short of
  any support grip, or the arms / the gun went 15-20 cm into his belly; a chest twist (v1's gunner stance) let the left reach but the right
  then fell 25 cm short; a left fist on his chest strap pressed the forearm 8-18 cm into his chest.
- **How to play them (lane A)**: drop the forced two-hand IK. While the Gatling is out, play `gat_idle` on the UPPER layer at weight 1 (Spine
  and up, over whatever the legs play: run / walk / idle), cross-fade to `gat_fire` while firing (0.1 s), back on release. The gun rides
  `weapon_root_right` as every gun does (GUN MOUNT STANDARD). Aim = the b117 aim split (Spine / Spine1 / Spine2) + at most a light pitch; no IK
  on either hand. The left hand needs nothing (no support grip in this hold). The FINGER GRIP can stay on for the right hand.
- The old `gatling_hipfire.jpg` (b130) was the two-hand IK idea: superseded.
