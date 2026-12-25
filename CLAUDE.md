# SANTA SLAYS v2 -- working rules (repo: santa_sleighs)

**Most of the game is PAUSED (Colin, Dec 24). The only thing being built is THE CORNER (`docs/areas/corner.md`). The direction in his words, with pictures: `docs/VISION.md`; it wins over everything older, `docs/STYLE.md` included.**

## THE FIRST RULE (Colin, Dec 24, on a hive box repainted as a toy factory)
> "all I wanted from the other game was the character controller, the locomotion, that kind of stuff. It's a completely different game. The ground grid shouldn't be
> deforming. There shouldn't be a ground grid. There shouldn't be things from the other game just re-skinned. That's not what we're going for."

- **From Cyanide we keep how it PLAYS IN THE HAND:** character controller, locomotion, animation system, twin sticks, camera, aim assist, melee and gun feel, breaking (blocks, fracture), net code, bots' brains, renderer and phone optimisations.
- **Everything he SEES or MEETS is Santa's own, designed from Christmas and from Colin's ideas:** world, streets, enemies and how they arrive, buildings, objectives, HUD, menus, effects.
- **A re-skin does not count.** Never take a Cyanide thing and give it a Christmas model with the same place, rules and loot. Remove it. If the game then needs something there, design it new: what is it in Santa's story, what does it do, why is it fun?
- The test before building: would this exist if Cyanide had never been made? If not, don't.
- **No helper messages** (Colin, Dec 24: "I don't like random text ... I don't need those little helper messages"). No tips, toasts or "HOLD X = Y" on the screen, ever. If something isn't clear without words, the design has to show it: a picture, a light, a sound, a movement. If something really must be explained in words, it lives IN the game (his): a little helper character who tells you, or something you read there, like a letter or a sign.
- **The Cyanide city is not our world.** The game's world is our own snowy neighbourhood. Nothing new is placed in the old city. No ground grid, no neon roads, no hives, no POWER CORE.

Santa Slays v2 uses the engine of **Cyanide** (`colinwillow/jax`, public: `GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/colinwillow/jax`). Read `HANDOVER.md` for the engine side.
The old game (v1, build 94) lives in `v1/` (playable at `/v1/`, also tag `v1`): copy from it, never edit it.

## Dec 23 to 25: THE BIG PUSH
New work goes into `pieces/` (own folder per area, seen in `showroom.html`), not into `src/`. Read `docs/BIG_PUSH.md` and `docs/STYLE.md`. Push with `bash tools/ship.sh "message"`. Before planning or modelling an enemy: `docs/HITS.md` (the number of hits comes first).

## How Colin works
- **Push straight to `main`.** No branches, no PRs. Commit, `git pull --rebase origin main`, `git push origin main`.
- Every build: bump the build number, say what changed in a line or two, **"shipped unverified"**. He playtests on his phone.
- **He verifies, you don't**: syntax / boot checks only (Cyanide's `bash tools/check.sh`). Screenshots and renders are welcome, but push
  FIRST, then send them. A new character or model: always show him how it looks.
- Build only what he asks for; one small slice at a time, refined.
- Never append `//` comments to a line that has code on it (it swallowed statements three times in v1).

## Parallel sessions (the producer runs these)
- The producer session splits work into LANES (`LANES.md`); each lane is its own visible cloud session that owns a disjoint set of files.
- A lane touches only its own files. A change that must reach another lane's file is kept small and named in the commit message.
- Something new to play gets an entry on the start page (`start.html`) in the same push: `docs/areas/start.md`.
- **Don't wait** (his, Dec 17): an independent idea gets its own lane right away; different workers do different things at the same time.
- On a rebase conflict over the build number, take the next number and push again.
- When a lane finishes a slice, update its row in `LANES.md` (status + one line) in the same push.

## Engine rules (inherited from Cyanide -- its README / docs are the house rules for the engine side)
- Three.js r180 vendored, native ES modules, no build step; the game is ONE module cut into ordered parts (`src/PARTS.txt`).
  A `const`/`let` used at load time must be declared in an earlier part.
- Tuning numbers live in tables. Velocities damp with `Math.exp(-k*dt)`, never a bare `*= k`.
- localStorage keys use the `santa.` prefix (never `jax.`): both games are served from the same github.io origin.
- Characters: Mixamo bone names + hand mounts (`weapon_root_right/left` ...); clips BAKED onto each rig the Cyanide way
  (`blender-addons/pipeline/bake.py`), not retargeted at runtime. His original model files are never edited; ours are `_rig` / `_game` copies.
- **EVERYTHING CARRIES A SELF-ILLUMINATED TEXTURE, ALWAYS** (Colin, Dec 24, on the new Santa beside the old: "every new character, every prop, everything always has a self-illuminated texture"). Its own paint shows a little without any light, dark paint lifted more than light paint, so nothing goes black in shadow. It is not a glow; lamps and neon get their extra on top. Model files: `python3 tools/rig/selflit.py file.glb`; street shaders: the same idea in the shader. Every sheet that shows a new thing shows it once in the darkest spot too. Never send Colin a picture with a raw, unlit model in it.
- **New characters are ONE-SIDED** (Dec 24, speed: painting the inside of Santa cost 14 % of a frame): export with "double sided" off, and give capes, scarves, hems and hair real
  thickness so nothing goes missing from behind. A two-sided file still works but costs more; `HONES` in `src/07_player.js` is the fix for old files, only after a look from all sides.
- **A fix he likes becomes the CODE DEFAULT** (his, Dec 17): Cyanide hid many fixes behind perf / debug switches saved in his phone's
  localStorage, so a fresh copy of the code came up untuned. When he approves a setting, change the default in code; the switch stays only as an A/B.
- **SOUNDS: real recorded CC0 files only** (his, Dec 17), from the open libraries Cyanide uses (jax `audio/AUDIO.md`: OpenGameArt CC0 packs etc.), credited
  in `audio/CREDITS.txt`. NEVER procedural / synth sounds, and no synth fallbacks. Ship formats iOS Safari decodes.
- **Held weapons: clips pose the arms** (his, Dec 17, on a forced two-hand IK Gatling: "arms cut through his body"). Never force both fists onto a gun
  pinned to the body; author / bake a hold clip on the character instead (lane B), IK at most a few cm on the support hand.
- **NEVER Mixamo's `Neutral_Idle`** (his, Dec 17: he hates it -- weight on one leg, hip shoved out, narrow slouched shoulders, hands through
  the body; it wrecks round characters). Stand-still clips are a planted, near-symmetric stance instead: an ACTION idle (left foot a little
  forward, right back, facing forward, arms asymmetric and ready) or a Dwarf Idle. `v1/` and Cyanide both used Neutral_Idle for `calm`: don't copy it.
- Naughty gags stay behind `CONTENT.level` (off on iOS), implied only, every such character clearly adult.
- Dec 24: assets are being built in sets for later use: `docs/areas/assets.md` (rules, limits, who makes what), inventory page `assets.html`.
