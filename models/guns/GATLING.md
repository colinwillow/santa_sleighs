# GATLING -- `models/guns/gatling.glb` (lane B)

Santa's signature gun (DESIGN.md): v1's snowflake minigun, the `gatling` in `v1/models/weapons/guns_rigged.glb` (his `guns_01.glb` is
never edited), rebuilt in Cyanide's gun format by `bash tools/rig_gatling.sh` (`tools/rig_gatling.py`, check `tools/rig_gatling_check.py`).
Pictures: `images/feedback/gatling_model.jpg` (the points), `gatling_on_santa.jpg` (on his joint in his clips), `gatling_hipfire.jpg` (the suggested hold).

## The file
- **Size**: 1.35 m muzzle to back end (Cyanide's rifle is .96, the rpg 1.0; v1 drew it ~1.7 m at this scale). One number in
  `tools/rig_gatling.sh` (or `gunMountM`'s `outer` scale in game).
- **Axes** (glTF, metres): barrel down **-X**, top **+Y**, like his other guns (docs/WEAPON_JOINTS.md 4). Origin = the right-hand grip.
- **Draws**: 2 meshes, 1 material: `gatling` (the body, 3,791 verts) and its child **`barrels`** (309 verts), one 1024 px WebP, Draco, 243 KB.
- **`barrels`**: its origin sits ON the spin axis (the cluster's centre within 5 mm), so it spins in place about its **local X** (the barrel
  line): `barrels.rotation.x += w * dt`. v1 spun it up to 30 rad/s while firing (`spin += ((firing ? 30 : 0) - spin) * (1 - exp(-(firing ? 5 : 1.5) dt))`).
- **Points** (empties, children of `gatling`; glTF metres from the origin):

| node | where | glTF position |
|---|---|---|
| `grip` | RIGHT (trigger) hand: the middle of the rear post of the top handle (a spade grip) | (0, 0, 0) |
| `grip_tip` | 6 cm down that post (toward the back / bottom): the handle line | (.036, -.047, -.007) |
| `grip_l` | SUPPORT hand: the front post of the top handle (a fore-grip) | (-.307, .116, .021) |
| `grip_l_tip` | 6 cm along it, toward the back | (-.259, .152, .017) |
| `muzzle` | the barrel tips, on the spin axis | (-1.21, -.221, -.048) |
| `eject` | casings: under the body, by the ammo belt | (-.58, -.357, -.019) |

Box: x -1.21 .. .14, y -.68 .. .17 (the belt hangs low), z ±.31.

## For the weapon code (lane A)
- `gunJoints(name, scene)` already reads `grip` / `grip_tip` from a file. It returns early without a `GUNPTS` entry, so add
  `GUNPTS.gatling = { h0: [0, 0, 0], d: [.6, -.79, -.12], bar: [-1, 0, 0] }` (d = the grip -> grip_tip direction; the file's own nodes win).
  The barrel is -X, so no `LONGFIX` turn is needed.
- The support grip is new to Cyanide's long guns (they lean on the clip's left arm); `RPG.gripL` + `rpgRestIK`'s left-arm IK is the
  pattern to copy onto `grip_l`.

## The hold on Santa (his short arms + belly, HANDOVER lesson 4)
- **On his joint in the baked clips** (`gatling_on_santa.jpg`): the mount is exact, but the clips are rifle clips. In the rifle aim and the run
  the barrel tips up 19-28 deg and his left fist is 33-41 cm from `grip_l`. In calm (the action idle) the gun hangs from his fist with the
  muzzle 11 cm off the floor. None of them is a Gatling hold.
- **Suggested: HIP FIRE from the belly** (in character, `gatling_hipfire.jpg`): a code-posed hold. The gun level, centred in front of him, its
  `grip` 25 cm forward of the Spine1 joint and 5 cm up; the right hand IK'd onto `grip` (it lands exactly), the left hand IK'd onto `grip_l`
  (it reaches within **8 cm**: close it with the IK's reach, or set the gun 3-5 cm closer / higher). Pushed out to the right (20 cm) the left
  hand falls 28 cm short and crosses his belly (v1's arm-inside-the-body problem): keep the gun centred. Aim = turn the upper body
  (the b117 aim split already shares that over Spine / Spine1 / Spine2) + a small pitch of the gun about `grip`.
- v1 ended on a per-weapon code pose tuned with sliders in a GUN POSE sandbox (v1 `characters.js` HOLD_BASE). The same sandbox is the way
  to let Colin set the final numbers.
