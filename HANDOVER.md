# SANTA SLAYS v2 -- HANDOVER (Dec 17)

For the session that rebuilds Santa Slays on top of **Jax / Cyan** (`colinwillow/jax`). Colin decided (Dec 17): start over from Jax
the way Jax started from Korajin -- its systems are built; we re-skin them with Santa's flavour. v1 (this repo as of build 94) is
tagged **`v1`** = commit `05e13de` (if the tag is missing, that commit is v1): `git checkout v1` (or `05e13de`) to see or copy anything from it.

## How Colin works (keep these)
- **Push straight to `main`**, no PRs unless he asks. Every build: bump the build number, say what changed in a line or two, **"shipped unverified"**.
- **He verifies, you don't.** Syntax/boot checks only. Screenshots and renders are welcome, but **push first**, then send them. A new
  character: always show him how it looks.
- **One small slice at a time**, refined until he says it's done. Build only what he asks for.
- **Parallel workers are fine** on disjoint files; each takes the next build number on a rebase conflict.
- Mobile first (portrait + landscape), page zoom locked, Three.js r180, no build step. Unity credentials (if ever) live in GitHub
  secrets only, never in chat.
- Use Jax's own CLAUDE.md / README / tools as the house rules for the engine side; this file only covers what Santa adds.

## The game (from v1 DESIGN.md -- read it in the v1 tag)
- **Santa Slays**: a bad, buff Santa with a Rambo-size Gatling + cigar, a sleigh pulled by buff reindeer, a destructible gingerbread
  town, milk + cookies as health/fuel. Cozy snow-diorama look (lavender fog, bloom), shooter mechanics.
- **Goal direction**: a Paperboy-style present-delivery run -- drop presents down chimneys (an ornament bomb down the chimney),
  shoot the snowmen and naughty houses.
- **Crew**: Santa (2.0 m) + two elf girls (1.8 m): one drives the reins on the dash, one rides the sack (waves, leans, cheers).
- **On foot**: hop off the sleigh, fight on the ground, call the sleigh back; crashes throw him out.
- **Enemies**: snowmen (melee, snowball throws, dismemberment); roster sheets in `images/reference/enemies/`.
- **Gingerfolk** civilians flee houses; naughty gags are gated by `CONTENT.level` (off on iOS), implied only, adults only.

## Assets to bring over (all in the v1 tag; his originals are never edited -- `_rig` files are our versions)
| asset | file | notes |
|---|---|---|
| Tough Santa (default) | `models/santa_tough_rig.glb` (orig `santa_tough.glb`) | + hand mounts (mounts.py) + hat chain `hat_01..03` + `hat_tip` |
| No-coat Santa | `models/santa_no_coat_rig.glb` (orig `santa_no_coat.glb`) | Auto-Rig Pro; fingers needed a rerun (`arp_smart_AI_samples` 6, `thresh` .35); hat chain points in v1 CLAUDE.md |
| Classic Santa | `models/santa.glb` | his first model |
| Red elf | `models/elf_girl_red_rig.glb` | + `jiggle_L/R` + mounts |
| Brown elf | `models/elf_girl_brown_rig.glb` | + jiggle + mounts, 73 joints (jiggle C values in v1 CLAUDE.md) |
| Classic elf | `models/elf_girl_jiggle.glb` | |
| Snowman monster | `models/enemies/snowman_monster_rig.glb` | ARP, 61 joints, 0.7 m |
| Sleigh | `models/sleighs/sleigh_01.glb` | 133 Tripo parts; v1 merges to 1 draw, parts break off, 2 rocket boosters (`src/sleighmodel.js`) |
| Guns | `models/weapons/guns_rigged.glb` (orig `guns_01.glb`) | gatling / rifle / rocket / snowball; sockets `grip_r grip_l muzzle eject`, Gatling `barrels` spins |
| Title + pause buttons | `images/ui/btn_*.webp`, `images/ui/p_*.webp` | his sticker-banner art (PLAY / SANDBOXES / OPTIONS; PAUSED / RESUME / OPTIONS / DEBUG / SANDBOXES / MAIN MENU) |
| Logo, icons | `images/logo.webp`, `icons/`, `apple-touch-icon.png` | icon version goes in the FILENAME, never `?v=` |
| Sounds | `audio/` + `CREDITS.txt` | gun spin-up/loop/spin-down, casings, crunch/debris, sleigh bells, hooves, milk gulp, UI, menu music |
| References | `images/reference/` | gingerbread kit sheet, house ref, enemy sheets, props sheet, controls size ref |

Every humanoid already has Mixamo bone names (`mixamorig_*`) and weapon/prop bones in both hands (`weapon_root_right/left`,
`weapon_tip(_2)`, `gun_tip_right/left`). **Bake their clips the Jax way** (`blender-addons/pipeline/bake.py`, as `tools/rig_jax.sh`
does) instead of v1's runtime retarget -- Jax's characters animate cleanly that way.

## Lessons paid for in v1 (don't relearn them)
1. **T-pose vs A-pose (b92)**: Mixamo / Y Bot clips rest in a T-pose; his rigs rest in A-poses (brown elf 49 deg below horizontal,
   Santas 17, red elf 8). A rest-relative rotation transfer carries that offset into every frame -- arms through bodies, waves that
   never lift. If anything retargets at runtime, align each arm bone's rest to the source's direction first (v1 `src/retarget.js`
   `ALIGN`; also ported to `colinwillow/retarget-anims` a400bf9). Check Santa's arms after baking either way.
2. **three.js skips unchanged values (b93)**: `PropertyMixer` only writes a bone when its mixed value changed. If code resets bones to
   bind before the mixer, every HELD pose (a frozen frame, a clamped one-shot end, single-key tracks) snaps to bind = the "T-pose
   on grenade throw". Either don't reset to bind, or re-write active bindings after `mixer.update` (v1 `anim.js` `writeAll`).
3. **Upper-body layers**: throws and shooting-in-the-air are an upper layer (Spine and up) over the legs' locomotion, weights summing
   to 1 per bone. Air pose = Mixamo **Floating** (his pick). Throw = hold right stick = frozen cocked-back wind-up, release = throw.
4. **Santa's gun hold**: his stubby arms + belly fight every clip. v1 ended on a code-posed hold per weapon, tuned in a GUN POSE
   sandbox with sliders (his saved No-coat Gatling pose in v1 `characters.js` `HOLD_BASE`). Give him a pose sandbox again.
5. **Pose check tool** (v1 `tools/pose/`): skeleton render, LEFT blue / RIGHT red, flags elbows inside the torso. Use one for every
   arm/gun change.
6. **Movement feel (b94, `MOVEMENT.md`)**: speed-blended gait with one shared phase and measured clip speeds, build-up + grip,
   no start lag, coyote + jump buffer, cancel windows on rolls and landings. Jax likely has its own -- prefer Jax's.
7. **Destruction must be big (b87)**: he wants a Gatling to take a house down in seconds -- low chunk hp, splash, pieces flying
   along the bullet, toppling walls, cave-ins, loud + camera shake. Jax's voxel destruction is the base; make the blocks gingerbread
   (break along jagged lines; his kit sheet).
8. Comments appended to a code line swallowed statements three times -- never append `//` to a line that has code on it.

## v1-only systems worth porting (Jax doesn't have them)
- **Sleigh flight** (`src/sleigh.js` `FLY` table, `src/rope.js` reindeer on ropes, `src/sleighmodel.js` breakable sleigh + boosters,
  crashes in `sleigh.js`): his core fantasy. Port the feel, rebuild on Jax's physics.
- **Present delivery** (`src/delivery.js`, DROPCAM) and the chimney goal.
- **Crew on the sleigh** (`src/crew.js`): elf driver on the reins, sidekick on the sack, Santa firing from the seat.
- **Gingerfolk + gags** (`src/gingerfolk.js`, `src/gag.js`) with the `CONTENT.level` gate.
- **Jetpack** (`src/jetpack.js`): candy-cane canisters on his back, left-stick hold in the air.
- The gingerbread house LOOK (`src/town.js` atlas paint: icing swirls, scalloped chocolate shingles, piped icing edges) as a
  texture/style reference for Jax's blocks.

## Suggested first slices (ask him; one at a time)
1. Copy Jax into this repo (leave out asset folders Santa won't use; Jax is 1.5 GB), strip the cyber content, boot it.
2. Santa in place of Jax: bake the 16 library clips onto `santa_tough_rig.glb`, Gatling on his hand mount, screenshot.
3. One gingerbread house out of Jax's voxels, shot to pieces with the Gatling.
4. Then the sleigh.
