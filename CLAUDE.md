# SANTA SLAYS v2 -- working rules (repo: santa_sleighs)

Santa Slays rebuilt on **Cyanide** (`colinwillow/jax`, public: `GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/colinwillow/jax`):
the same engine (twin sticks, mobile first, toon look, breakable blocks, melee, auto aim / aim assist, movement, animation, multiplayer
co-op + versus, bots), re-skinned as Christmas: Santa, elves, snowmen, gingerbread, cookies, abominable snowmen. Read `HANDOVER.md` first.
The old game (v1, build 94) lives in `v1/` (playable at `/v1/`, also tag `v1`): copy from it, never edit it.

## Dec 23 to 25: THE BIG PUSH
New work goes into `pieces/` (own folder per area, seen in `showroom.html`), not into `src/`. Read `docs/BIG_PUSH.md` and `docs/STYLE.md`. Push with `bash tools/ship.sh "message"`.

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
