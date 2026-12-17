# LANES -- who is building what (the producer keeps this board)

Each lane is its own cloud session, owns the files listed, pushes to main. Update your row when a slice ships.

| lane | owns | slice | status |
|---|---|---|---|
| A. core port | root `index.html`, `src/`, `vendor/`, `tools/` (Cyanide's), `ui/`, `audio/`, `models/` except `models/characters/santa*` + `models/characters/elf*` | Cyanide's lean core copied in, cyber-only systems stripped, boots on a phone | **shipped b103**: 67 of Cyanide's 109 parts (43 cyber-only cut, stand-ins in `src/00e_cut.js`), ~65 MB of assets, `santa.*` keys, `SS-` rooms, one stand-in hero; boots headless to play + firstcontact fight clean (README.md). b104 NaN fix; **b105 Santa is the default hero** (CYANIDE second); **b106 gingerbread blocks plugged in** (look unverified). Next: the Gatling as a weapon |
| B. santa bake | `models/characters/santa*`, `tools/rig_santa*`, `images/feedback/santa_*`, `docs/NEW_CHARACTER.md` | NO-COAT Santa replaces Tough Santa: clean fingers, weapon joints written into the GLB, melee clips | **b107 shipped unverified**: `models/characters/santa_nocoat.glb` (v1's no-coat rig, Mixamo hand order, weapon joints from Cyanide's fist frame = the game's own re-seat to 0 mm, 59 clips incl. katana / melee / kicks / pistol pack, nothing missing); in-game check: pistol + rifle 0 / 0 / 0 in STANDARD, 18 sockets resolve; strips `images/feedback/santa_nocoat_*.jpg`; **lane A: switch the `santa` row's file to `santa_nocoat.glb`** (row in `models/characters/SANTA.md`); every new character follows `docs/NEW_CHARACTER.md` |
| D. elves + snowman | `models/characters/elf*`, `models/enemies/`, `tools/rig_elf*`, `tools/rig_snowman*`, `images/feedback/elf_*`, `images/feedback/snowman_*` | red + brown elf and the snowman monster through docs/NEW_CHARACTER.md | started Dec 17 |
| C. gingerbread blocks | `textures/gingerbread/`, `tools/ginger_*`, `docs/GINGERBREAD_BLOCKS.md` | gingerbread block textures / atlas in Cyanide's block format + how to plug them in | **b101 shipped unverified**: 4x4 gingerbread atlas (16 tiles: cookie x4, crumb, choc shingle, icing trim, candy stripe, peppermint, gumdrop, cookie stone, glowing window, snow top / cap, sugar cookie, rope pillar) + glow / rough maps + a 2x2 block_atlas drop-in; `ginPaint` GLSL drops into `pjPaint` (lane A's 4-step diff in `docs/GINGERBREAD_BLOCKS.md`) |

## Direction (his, Dec 17, after the first playtest)
Keep Cyanide's dystopian neon world for now -- "dystopian Santa", a hybrid; he'll make enemies in this style. But it must not read as Cyanide:
no Cyan, no Cyanide name / logo / loader / select art. Characters: Santa (no-coat), the elf girls (helpers or playable, undecided).
Enemies: the snowman monster first, more coming from him.

## Next up (not started)
- Santa as the playable hero (needs A + B) -- one line in Cyanide's `CHARS`.
- One gingerbread house from Cyanide's breakable blocks, shot to pieces with the Gatling (needs A + C).
- The sleigh (port v1's flight feel onto Cyanide's physics).
- Enemies re-skinned: snowman monster first. Modes: Cyanide's FFA / 1v1 / 2v2 / zombies, Christmas-themed.
